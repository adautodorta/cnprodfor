// Popula o checklist do culto (seções + atividades).
// Uso: node --env-file=.env prisma/seed-culto-checklist.mjs
import { PrismaClient } from "../src/generated/prisma/index.js";

const prisma = new PrismaClient();

const sections = [
  {
    title: "Pré-culto",
    duration: null,
    tasks: [
      "Chegar com 40 minutos de antecedência.",
      "Alinhar programação com Stage.",
      "Confirmar pregador, tema, referência bíblica e palavra de oferta.",
      "Se pregador de fora, perguntar a preferência de temperatura da água.",
      "Pegar versículo com responsável pela oferta.",
      "Confirmar avisos e pedidos de oração.",
      "Passar informações para a equipe técnica.",
      "Organizar café, água e objetos de apoio.",
      "Providenciar Santa Ceia, quando aplicável, e confirmar se será realizada no início ou final da Palavra.",
      "Organizar apresentações de crianças, quando houver.",
      "Organizar ajuda de custo da banda (cultos das 10h e 17h).",
    ],
  },
  {
    title: "Louvor",
    duration: "20 min",
    tasks: [
      "Permanecer no backstage com o Stage.",
      "Acompanhar programação e setlist.",
      "Manter controle de acesso ao backstage.",
    ],
  },
  {
    title: "CN News",
    duration: null,
    tasks: [
      "Acompanhar vídeo e áudio.",
      "Receber o pregador e preservar seu momento de concentração.",
    ],
  },
  {
    title: "Acolhimento / Palavra de oferta",
    duration: "7 min",
    tasks: [
      "Garantir que o responsável pela oferta esteja preparado.",
      "Apoiar a organização do backstage.",
    ],
  },
  {
    title: "Instrumental + Louvor",
    duration: "2 a 3 + 7 min",
    tasks: [
      "Acompanhar a transição da oferta para o louvor.",
      "Nos últimos 2 minutos, entrar com o Stage levando mesas e água para o pregador.",
    ],
  },
  {
    title: "Pregação",
    duration: "40 a 50 min",
    tasks: [
      "Garantir água e suporte ao pregador.",
      "Manter silêncio e organização no backstage.",
      "Evitar circulação durante a ministração.",
    ],
  },
  {
    title: "Encerramento",
    duration: "flexível (até 10 min)",
    tasks: [
      "Retirar mesas e objetos utilizados pelo pregador.",
      "Retirar taça, jarra, copos e bandeja.",
      "Retirar café e organizar o espaço.",
      "Entregar ajuda de custo à banda, quando aplicável.",
      "Alinhar encerramento com Stage.",
      "Comunicar intercorrências aos líderes.",
    ],
  },
];

async function main() {
  const existing = await prisma.cultoSection.count();
  if (existing > 0) {
    console.log(`Checklist do culto já possui ${existing} seção(ões). Nada foi alterado.`);
    return;
  }

  for (const [index, section] of sections.entries()) {
    await prisma.cultoSection.create({
      data: {
        title: section.title,
        duration: section.duration,
        order: index,
        activities: {
          create: section.tasks.map((name, taskIndex) => ({ name, order: taskIndex })),
        },
      },
    });
  }

  console.log(`Criadas ${sections.length} seções do checklist do culto.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
