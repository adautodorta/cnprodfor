import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  const sections = await prisma.cultoSection.findMany({
    orderBy: { order: "asc" },
    include: {
      activities: { orderBy: { order: "asc" } },
    },
  });
  return NextResponse.json(sections);
}

export async function POST(req: Request) {
  try {
    const { title, duration } = await req.json();

    if (!title) {
      return NextResponse.json({ error: "O nome da seção é obrigatório." }, { status: 400 });
    }

    const count = await prisma.cultoSection.count();
    const newSection = await prisma.cultoSection.create({
      data: {
        title,
        duration: duration?.trim() ? duration.trim() : null,
        order: count,
      },
      include: { activities: true },
    });

    return NextResponse.json(newSection, { status: 201 });
  } catch (error) {
    console.error("Falha ao criar seção do culto:", error);
    return NextResponse.json({ error: "Não foi possível criar a seção." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const { order, delete: deleteIds } = await req.json();

    await prisma.$transaction(async (tx) => {
      if (order) {
        for (const { id, order: idx } of order) {
          await tx.cultoSection.update({ where: { id }, data: { order: idx } });
        }
      }

      if (deleteIds && deleteIds.length > 0) {
        await tx.cultoSection.deleteMany({ where: { id: { in: deleteIds } } });
      }
    });

    return NextResponse.json({ message: "Checklist do culto atualizado com sucesso." });
  } catch (error) {
    console.error("Falha ao atualizar seções do culto:", error);
    return NextResponse.json({ error: "Não foi possível salvar as alterações." }, { status: 500 });
  }
}
