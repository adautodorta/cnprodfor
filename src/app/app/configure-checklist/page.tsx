"use client"

import { useEffect, useState } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { SortableList } from "../_components/sortable-list";
import { ActivityItem } from "../_components/activity-item";
import { ChevronDown, ChevronUp, SaveAll, Trash2 } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ActivityItemSkeleton } from "../_components/activity-item-skeleton";
import { ChecklistEmptyState } from "../_components/checklist-empty-state";

type Activity = { id: string; name: string };
type CultoSection = {
  id: string;
  title: string;
  duration: string | null;
  activities: Activity[];
};
type TargetList = 'p1' | 'stage' | 'culto';

export default function ConfigureChecklist() {
  const [p1Activities, setP1Activities] = useState<Activity[]>([]);
  const [stageActivities, setStageActivities] = useState<Activity[]>([]);
  const [cultoSections, setCultoSections] = useState<CultoSection[]>([]);

  const [deletedP1Ids, setDeletedP1Ids] = useState<string[]>([]);
  const [deletedStageIds, setDeletedStageIds] = useState<string[]>([]);
  const [deletedCultoSectionIds, setDeletedCultoSectionIds] = useState<string[]>([]);
  const [deletedCultoActivityIds, setDeletedCultoActivityIds] = useState<string[]>([]);

  const [loading, setLoading] = useState(true);

  const [newTaskName, setNewTaskName] = useState("");
  const [targetList, setTargetList] = useState<TargetList>('p1');
  const [newTaskSectionId, setNewTaskSectionId] = useState("");
  const [newSectionTitle, setNewSectionTitle] = useState("");
  const [newSectionDuration, setNewSectionDuration] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetch("/api/p1-activities").then((res) => res.json()),
      fetch("/api/stage-activities").then((res) => res.json()),
      fetch("/api/culto-sections").then((res) => res.json()),
    ])
      .then(([p1Data, stageData, cultoData]) => {
        setP1Activities(p1Data);
        setStageActivities(stageData);
        setCultoSections(cultoData);
      })
      .catch(error => console.error("Falha ao carregar checklists:", error))
      .finally(() => setLoading(false));
  }, []);

  function handleDelete(id: string, type: 'p1' | 'stage') {
    if (type === 'p1') {
      setP1Activities((items) => items.filter((i) => i.id !== id));
      setDeletedP1Ids((ids) => [...ids, id]);
    } else {
      setStageActivities((items) => items.filter((i) => i.id !== id));
      setDeletedStageIds((ids) => [...ids, id]);
    }
  }

  function handleDeleteCultoActivity(sectionId: string, activityId: string) {
    setCultoSections((sections) =>
      sections.map((section) =>
        section.id === sectionId
          ? { ...section, activities: section.activities.filter((a) => a.id !== activityId) }
          : section
      )
    );
    setDeletedCultoActivityIds((ids) => [...ids, activityId]);
  }

  function handleDeleteCultoSection(sectionId: string) {
    setCultoSections((sections) => sections.filter((s) => s.id !== sectionId));
    setDeletedCultoSectionIds((ids) => [...ids, sectionId]);
  }

  function handleMoveCultoSection(index: number, direction: -1 | 1) {
    setCultoSections((sections) => {
      const target = index + direction;
      if (target < 0 || target >= sections.length) return sections;

      const reordered = [...sections];
      [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
      return reordered;
    });
  }

  function setSectionActivities(sectionId: string, activities: Activity[]) {
    setCultoSections((sections) =>
      sections.map((section) => (section.id === sectionId ? { ...section, activities } : section))
    );
  }

  async function handleSave(type: 'p1' | 'stage') {
    setIsSaving(true);
    const isP1 = type === 'p1';
    const endpoint = isP1 ? "/api/p1-activities" : "/api/stage-activities";
    const activities = isP1 ? p1Activities : stageActivities;
    const deletedIds = isP1 ? deletedP1Ids : deletedStageIds;

    await fetch(endpoint, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        order: activities.map((a, idx) => ({ id: a.id, order: idx })),
        delete: deletedIds,
      }),
    });

    if (isP1) setDeletedP1Ids([]);
    else setDeletedStageIds([]);

    setIsSaving(false);
  }

  async function handleSaveCulto() {
    setIsSaving(true);

    await fetch("/api/culto-sections", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        order: cultoSections.map((section, idx) => ({ id: section.id, order: idx })),
        delete: deletedCultoSectionIds,
      }),
    });

    await fetch("/api/culto-activities", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        order: cultoSections.flatMap((section) =>
          section.activities.map((activity, idx) => ({ id: activity.id, order: idx }))
        ),
        delete: deletedCultoActivityIds,
      }),
    });

    setDeletedCultoSectionIds([]);
    setDeletedCultoActivityIds([]);
    setIsSaving(false);
  }

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    if (!newTaskName.trim()) return;
    if (targetList === 'culto' && !newTaskSectionId) return;

    setIsSaving(true);

    if (targetList === 'culto') {
      const response = await fetch("/api/culto-activities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newTaskName, sectionId: newTaskSectionId }),
      });

      if (response.ok) {
        const newActivity: Activity = await response.json();
        setCultoSections((sections) =>
          sections.map((section) =>
            section.id === newTaskSectionId
              ? { ...section, activities: [...section.activities, newActivity] }
              : section
          )
        );
        setNewTaskName("");
      } else {
        console.error("Falha ao criar tarefa do culto");
      }

      setIsSaving(false);
      return;
    }

    const endpoint = targetList === 'p1' ? "/api/p1-activities" : "/api/stage-activities";

    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newTaskName }),
    });

    if (response.ok) {
        const newActivity = await response.json();
        if (targetList === 'p1') {
            setP1Activities(current => [...current, newActivity]);
        } else {
            setStageActivities(current => [...current, newActivity]);
        }
        setNewTaskName("");
    } else {
        console.error("Falha ao criar tarefa");
    }

    setIsSaving(false);
  }

  async function handleAddSection(e: React.FormEvent) {
    e.preventDefault();
    if (!newSectionTitle.trim()) return;

    setIsSaving(true);

    const response = await fetch("/api/culto-sections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: newSectionTitle, duration: newSectionDuration }),
    });

    if (response.ok) {
      const newSection: CultoSection = await response.json();
      setCultoSections((sections) => [...sections, { ...newSection, activities: [] }]);
      setNewSectionTitle("");
      setNewSectionDuration("");
    } else {
      console.error("Falha ao criar seção do culto");
    }

    setIsSaving(false);
  }

  return (
    <div className="w-full max-w-md p-8">
      <div className="mt-10 justify-between flex items-center">
        <h1 className="text-3xl font-bold">Checklist</h1>

        <Dialog>
          <DialogTrigger asChild>
            <Button variant="secondary">Criar tarefa</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Adicionar Nova Tarefa</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAddTask}>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="task-name" className="text-right">
                    Nome
                  </Label>
                  <Input
                    id="task-name" 
                    value={newTaskName} 
                    onChange={(e) => setNewTaskName(e.target.value)} 
                    className="col-span-3" 
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="target-list" className="text-right">
                    Lista
                  </Label>
                  <Select onValueChange={(value: TargetList) => setTargetList(value)} defaultValue="p1">
                    <SelectTrigger className="col-span-3">
                      <SelectValue placeholder="Selecione a lista" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="p1">Atividades P1</SelectItem>
                      <SelectItem value="stage">Atividades de Stage</SelectItem>
                      <SelectItem value="culto">Programação do culto</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {targetList === 'culto' && (
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="task-section" className="text-right">
                      Seção
                    </Label>
                    <Select onValueChange={(value) => setNewTaskSectionId(value)} value={newTaskSectionId}>
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Selecione a seção" />
                      </SelectTrigger>
                      <SelectContent>
                        {cultoSections.map((section) => (
                          <SelectItem value={section.id} key={section.id}>
                            {section.title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
              <DialogFooter>
                <DialogClose asChild>
                    <Button type="submit" disabled={isSaving}>
                        {isSaving ? "Salvando..." : "Salvar Tarefa"}
                    </Button>
                </DialogClose>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

      </div>

      <p className="mt-4 text-sm text-muted-foreground">
        Você está no lugar certo<br />para editar o checklist geral.
      </p>

      <Accordion className="mt-7" type="single" collapsible>
        <AccordionItem value="item-1">
          <AccordionTrigger>Atividades P1</AccordionTrigger>
          <AccordionContent>
            <Button onClick={() => handleSave('p1')} disabled={isSaving} className="w-full gap-2 mb-4">
              <SaveAll size={16} /> Salvar Checklist P1
            </Button>
            {loading ? (
                <div className="space-y-4">
                    {Array.from({ length: 3 }).map((_, i) => (
                        <ActivityItemSkeleton key={i} />
                    ))}
                </div>
            ) : p1Activities.length === 0 ? (
                <ChecklistEmptyState
                title="Nenhuma Tarefa P1"
                description="Você ainda não adicionou tarefas. Clique em 'Criar tarefa' para começar."
                />
            ) : (
                <SortableList
                items={p1Activities}
                setItems={setP1Activities}
                renderItem={(activity) => (
                    <ActivityItem name={activity.name} onDelete={() => handleDelete(activity.id, 'p1')} />
                )}
                />
            )}
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="item-2">
          <AccordionTrigger>Atividades de Stage</AccordionTrigger>
          <AccordionContent>
            <Button onClick={() => handleSave('stage')} disabled={isSaving} className="w-full gap-2 mb-4">
               <SaveAll size={16} /> Salvar Checklist Stage
            </Button>
            {loading ? (
                <div className="space-y-4">
                    {Array.from({ length: 3 }).map((_, i) => (
                        <ActivityItemSkeleton key={i} />
                    ))}
                </div>
            ) : stageActivities.length === 0 ? (
                <ChecklistEmptyState
                    title="Nenhuma Tarefa de Stage"
                    description="Comece adicionando a primeira tarefa para este checklist."
                />
            ) : (
                <SortableList
                    items={stageActivities}
                    setItems={setStageActivities}
                    renderItem={(activity) => (
                        <ActivityItem name={activity.name} onDelete={() => handleDelete(activity.id, 'stage')} />
                    )}
                />
            )}
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="item-3">
          <AccordionTrigger>Programação do culto</AccordionTrigger>
          <AccordionContent>
            <Button onClick={handleSaveCulto} disabled={isSaving} className="w-full gap-2 mb-4">
              <SaveAll size={16} /> Salvar Programação do culto
            </Button>

            <Dialog>
              <DialogTrigger asChild>
                <Button variant="secondary" className="w-full mb-4">Criar seção</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Adicionar Nova Seção</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleAddSection}>
                  <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="section-title" className="text-right">
                        Nome
                      </Label>
                      <Input
                        id="section-title"
                        value={newSectionTitle}
                        onChange={(e) => setNewSectionTitle(e.target.value)}
                        className="col-span-3"
                      />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="section-duration" className="text-right">
                        Duração
                      </Label>
                      <Input
                        id="section-duration"
                        value={newSectionDuration}
                        onChange={(e) => setNewSectionDuration(e.target.value)}
                        placeholder="Opcional. Ex: 20 min"
                        className="col-span-3"
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <DialogClose asChild>
                      <Button type="submit" disabled={isSaving}>
                        {isSaving ? "Salvando..." : "Salvar Seção"}
                      </Button>
                    </DialogClose>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>

            {loading ? (
              <div className="space-y-4">
                {Array.from({ length: 3 }).map((_, i) => (
                  <ActivityItemSkeleton key={i} />
                ))}
              </div>
            ) : cultoSections.length === 0 ? (
              <ChecklistEmptyState
                title="Nenhuma seção do culto"
                description="Comece criando uma seção e depois adicione as tarefas dela."
              />
            ) : (
              <div className="space-y-6">
                {cultoSections.map((section, index) => (
                  <div key={section.id} className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-col">
                        <span className="text-sm font-semibold uppercase">{section.title}</span>
                        {section.duration && (
                          <span className="text-xs text-muted-foreground">{section.duration}</span>
                        )}
                      </div>
                      <div className="flex items-center">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Mover seção para cima"
                          disabled={index === 0}
                          onClick={() => handleMoveCultoSection(index, -1)}
                        >
                          <ChevronUp size={16} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Mover seção para baixo"
                          disabled={index === cultoSections.length - 1}
                          onClick={() => handleMoveCultoSection(index, 1)}
                        >
                          <ChevronDown size={16} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Excluir seção"
                          onClick={() => handleDeleteCultoSection(section.id)}
                        >
                          <Trash2 size={16} className="text-red-500" />
                        </Button>
                      </div>
                    </div>

                    {section.activities.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        Nenhuma tarefa nesta seção.
                      </p>
                    ) : (
                      <SortableList
                        items={section.activities}
                        setItems={(activities) => setSectionActivities(section.id, activities)}
                        renderItem={(activity) => (
                          <ActivityItem
                            name={activity.name}
                            onDelete={() => handleDeleteCultoActivity(section.id, activity.id)}
                          />
                        )}
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </AccordionContent>
        </AccordionItem>

      </Accordion>
    </div>
  );
}
