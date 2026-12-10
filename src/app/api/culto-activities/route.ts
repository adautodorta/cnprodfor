import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { name, sectionId } = await req.json();

    if (!name || !sectionId) {
      return NextResponse.json(
        { error: "O nome da atividade e a seção são obrigatórios." },
        { status: 400 }
      );
    }

    const count = await prisma.cultoActivity.count({ where: { sectionId } });
    const newActivity = await prisma.cultoActivity.create({
      data: {
        name,
        sectionId,
        order: count,
      },
    });

    return NextResponse.json(newActivity, { status: 201 });
  } catch (error) {
    console.error("Falha ao criar atividade do culto:", error);
    return NextResponse.json({ error: "Não foi possível criar a atividade." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const { order, delete: deleteIds } = await req.json();

    await prisma.$transaction(async (tx) => {
      if (order) {
        for (const { id, order: idx } of order) {
          await tx.cultoActivity.update({ where: { id }, data: { order: idx } });
        }
      }

      if (deleteIds && deleteIds.length > 0) {
        await tx.cultoActivity.deleteMany({ where: { id: { in: deleteIds } } });
      }
    });

    return NextResponse.json({ message: "Atividades do culto atualizadas com sucesso." });
  } catch (error) {
    console.error("Falha ao atualizar atividades do culto:", error);
    return NextResponse.json({ error: "Não foi possível salvar as alterações." }, { status: 500 });
  }
}
