import { PrismaClient, LessonMode, LessonStatus, SubscriptionStatus, PaymentStatus, ReminderStatus, DeliveryStatus, WebhookProcessingStatus } from "@prisma/client";
import { addDays, addHours, setHours, setMinutes } from "date-fns";
import { fromZonedTime } from "date-fns-tz";

const prisma = new PrismaClient();
const TOKYO = "Asia/Tokyo";

function jst(daysFromNow: number, hour: number, minute = 0) {
  const base = addDays(new Date(), daysFromNow);
  const local = setMinutes(setHours(base, hour), minute);
  return fromZonedTime(local, TOKYO);
}

async function main() {
  await prisma.notificationDelivery.deleteMany();
  await prisma.reminderJob.deleteMany();
  await prisma.bookingLock.deleteMany();
  await prisma.lesson.deleteMany();
  await prisma.testimonial.deleteMany();
  await prisma.tutorAvailability.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.subscription.deleteMany();
  await prisma.student.deleteMany();
  await prisma.webhookEvent.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.parent.deleteMany();
  await prisma.tutor.deleteMany();

  const parent = await prisma.parent.create({
    data: {
      id: "parent_demo_sakura",
      email: "sakura.parent@example.com",
      name: "Sakura Tanaka",
      phone: "+81-90-1234-5678",
      preferredLang: "en",
      lineUserId: "demo-line-sakura",
      wechatOpenId: "demo-wechat-sakura",
    },
  });

  const student = await prisma.student.create({
    data: {
      id: "student_demo_ken",
      parentId: parent.id,
      name: "Ken Tanaka",
      grade: "IB DP Year 1",
      school: "International School of Tokyo",
      subjects: JSON.stringify(["IB Economics HL", "IB Math AA SL"]),
      goals: "Raise predicted grades and build exam confidence",
    },
  });

  const student2 = await prisma.student.create({
    data: {
      id: "student_demo_mia",
      parentId: parent.id,
      name: "Mia Tanaka",
      grade: "Pre-IB Grade 9",
      school: "International School of Tokyo",
      subjects: JSON.stringify(["Pre-IB Science", "English"]),
      goals: "Strengthen foundations before DP",
    },
  });

  const tutors = await Promise.all([
    prisma.tutor.create({
      data: {
        id: "tutor_jack_po",
        slug: "jack-po",
        name: "Jack Po",
        nameJa: "ジャック・ポー",
        nameZh: "Jack Po",
        portraitUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&h=1000&fit=crop",
        university: "University of Toronto",
        degree: "Economics & International Relations",
        ibScore: "45/45",
        satScore: "1480",
        subjects: JSON.stringify([
          "IB Business Management SL",
          "IB Economics HL",
          "IB Economics SL",
        ]),
        languages: JSON.stringify(["English", "Japanese"]),
        bioEn:
          "I scored 45/45 in the IB and now study Economics at the University of Toronto. I help students turn abstract models into clear, exam-ready answers — without losing the human curiosity that makes Economics interesting.",
        bioJa:
          "IBで45/45を取得し、現在はトロント大学で経済学を学んでいます。抽象的なモデルを、試験で使える明確な答えに変えるお手伝いをします。",
        bioZh:
          "我在 IB 取得 45/45，目前在多伦多大学学习经济学。我帮助学生把抽象模型变成清晰、可应试的答案。",
        approachEn:
          "Lessons start with what you already understand, then we close the gap with worked examples, past-paper timing, and a short written plan you can reuse before exams.",
        approachJa:
          "まず理解しているところから始め、例題・過去問の時間配分・試験前に使える短いプランでギャップを埋めます。",
        approachZh:
          "从你已理解的部分开始，再用例题、真题计时和考前可复用的短计划填补差距。",
        hourlyRateJpy: 6500,
        lessonDurations: JSON.stringify([60, 90]),
        onlineAvailable: true,
        inPersonAvailable: true,
        inPersonArea: "Shibuya / online",
        rating: 4.95,
        reviewCount: 28,
        featured: true,
      },
    }),
    prisma.tutor.create({
      data: {
        id: "tutor_jyoti",
        slug: "jyotiswaroop",
        name: "Jyotiswaroop Bramhannapalli",
        nameJa: "ジョティスワループ",
        nameZh: "Jyotiswaroop",
        portraitUrl: "https://images.unsplash.com/photo-1527980965255-d3b416303d12?w=800&h=1000&fit=crop",
        university: "Hull York Medical School",
        degree: "Medicine",
        ibScore: "45/45",
        subjects: JSON.stringify([
          "IB Biology HL",
          "IB Biology SL",
          "IB Chemistry HL",
        ]),
        languages: JSON.stringify(["English", "Japanese"]),
        bioEn:
          "Medicine student and IB 45 scorer. I specialise in Biology and Chemistry HL — diagrams, mechanisms, and command-term precision.",
        bioJa:
          "医学部生でIB 45点取得。生物・化学HLを専門に、図解・メカニズム・コマンドタームの精度を高めます。",
        bioZh:
          "医学院学生，IB 45分。专注生物与化学 HL，强化图解、机制与指令词准确度。",
        approachEn:
          "Visual explanations first, then active recall. Every lesson ends with a concise report and targeted homework.",
        approachJa:
          "まず視覚的に説明し、その後アクティブリコール。毎回短いレポートと宿題で締めます。",
        approachZh:
          "先可视化讲解，再主动回忆。每节课以简明报告和针对性作业结束。",
        hourlyRateJpy: 6000,
        onlineAvailable: true,
        inPersonAvailable: false,
        rating: 4.9,
        reviewCount: 19,
        featured: true,
      },
    }),
    prisma.tutor.create({
      data: {
        id: "tutor_arnav",
        slug: "arnav-m",
        name: "Arnav M",
        nameJa: "アルナヴ",
        nameZh: "Arnav M",
        portraitUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=800&h=1000&fit=crop",
        university: "The University of Tokyo",
        degree: "Chemistry",
        ibScore: "44/45",
        satScore: "1520",
        subjects: JSON.stringify([
          "IB Chemistry HL",
          "IB Chemistry SL",
          "IB Economics SL",
          "SAT Math",
        ]),
        languages: JSON.stringify(["English", "Japanese"]),
        bioEn:
          "Tokyo University Chemistry graduate pathway. Calm, structured lessons for students who want clarity under exam pressure.",
        bioJa:
          "東京大学化学系。試験のプレッシャーの中でもクリアに考えるための、落ち着いた構成のレッスンです。",
        bioZh:
          "东京大学化学方向。以沉稳、结构化的课程帮助学生在考试压力下保持清晰。",
        approachEn:
          "Concept map → practice set → timed drill. Parents receive a written summary after every session.",
        approachJa:
          "概念マップ → 練習 → 時間制限ドリル。毎回保護者向けの書面サマリーをお渡しします。",
        approachZh:
          "概念图 → 练习 → 限时训练。每次课后家长都会收到书面总结。",
        hourlyRateJpy: 7000,
        onlineAvailable: true,
        inPersonAvailable: true,
        inPersonArea: "Bunkyo / online",
        rating: 4.92,
        reviewCount: 22,
        featured: true,
      },
    }),
    prisma.tutor.create({
      data: {
        id: "tutor_hana",
        slug: "hana-saito",
        name: "Hana Saito",
        nameJa: "斎藤 花",
        nameZh: "斋藤花",
        portraitUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=800&h=1000&fit=crop",
        university: "Keio University",
        degree: "Literature",
        ibScore: "42/45",
        subjects: JSON.stringify([
          "IB English A HL",
          "IB English B HL",
          "TOK",
        ]),
        languages: JSON.stringify(["Japanese", "English", "中文"]),
        bioEn:
          "Keio literature graduate mentoring international-school students in English A, English B and TOK — with bilingual feedback for families in Tokyo.",
        bioJa:
          "慶應義塾大学文学部卒。英語A・英語B・TOKを中心に、東京のインター生とご家庭をバイリンガルでサポートします。",
        bioZh:
          "庆应义塾大学文学部毕业。专注英语 A、英语 B 与 TOK，为东京国际学校家庭提供双语反馈。",
        approachEn:
          "Close reading, thesis scaffolding, and gentle critique. Essays improve when structure becomes a habit.",
        approachJa:
          "精読・論旨の骨組み・やさしい添削。構造が習慣になるとエッセイは伸びます。",
        approachZh:
          "精读、论点搭架与温和批改。当结构成为习惯，写作就会提升。",
        hourlyRateJpy: 5500,
        onlineAvailable: true,
        inPersonAvailable: true,
        inPersonArea: "Setagaya / online",
        rating: 4.88,
        reviewCount: 15,
        featured: false,
      },
    }),
  ]);

  for (const tutor of tutors) {
    const slots = [
      { dayOfWeek: 1, startTime: "16:00", endTime: "21:00" },
      { dayOfWeek: 2, startTime: "17:00", endTime: "21:00" },
      { dayOfWeek: 3, startTime: "16:00", endTime: "21:00" },
      { dayOfWeek: 4, startTime: "17:00", endTime: "21:00" },
      { dayOfWeek: 5, startTime: "16:00", endTime: "20:00" },
      { dayOfWeek: 6, startTime: "10:00", endTime: "18:00" },
    ];
    for (const slot of slots) {
      await prisma.tutorAvailability.create({
        data: {
          tutorId: tutor.id,
          ...slot,
          mode: LessonMode.ONLINE,
        },
      });
      if (tutor.inPersonAvailable) {
        await prisma.tutorAvailability.create({
          data: {
            tutorId: tutor.id,
            ...slot,
            mode: LessonMode.IN_PERSON,
          },
        });
      }
    }
  }

  await prisma.testimonial.createMany({
    data: [
      {
        tutorId: "tutor_jack_po",
        parentName: "A. Nakamura (sample)",
        contentEn:
          "Jack made Economics HL feel manageable. Ken’s predicted grade moved from 5 to 6 within a term. [Sample content]",
        contentJa:
          "ジャック先生のおかげで経済HLが整理できました。予想成績が1学期で5から6に。［サンプル］",
        contentZh:
          "Jack 让经济 HL 变得可控。预测分一学期内从 5 提到 6。[示例内容]",
        rating: 5,
        isSample: true,
      },
      {
        tutorId: "tutor_jack_po",
        parentName: "M. Chen (sample)",
        contentEn:
          "Clear reports after every lesson helped us stay involved without hovering. [Sample content]",
        contentJa:
          "毎回のレポートで、過干渉せずに状況を把握できました。［サンプル］",
        contentZh:
          "每节课后的报告让我们既能跟进又不必过度干预。[示例内容]",
        rating: 5,
        isSample: true,
      },
      {
        tutorId: "tutor_jyoti",
        parentName: "R. Patel (sample)",
        contentEn:
          "Diagrams and command terms finally clicked for Biology HL. [Sample content]",
        contentJa:
          "生物HLの図解とコマンドタームがやっと腹落ちしました。［サンプル］",
        contentZh:
          "生物 HL 的图解和指令词终于通了。[示例内容]",
        rating: 5,
        isSample: true,
      },
    ],
  });

  const upcomingStart = jst(2, 18, 0);
  const upcomingEnd = addHours(upcomingStart, 1);
  const lesson1 = await prisma.lesson.create({
    data: {
      id: "lesson_upcoming_1",
      tutorId: "tutor_jack_po",
      parentId: parent.id,
      studentId: student.id,
      mode: LessonMode.ONLINE,
      status: LessonStatus.CONFIRMED,
      startsAt: upcomingStart,
      endsAt: upcomingEnd,
      durationMinutes: 60,
      priceJpy: 6500,
      locationNote: "Zoom link sent via LINE",
    },
  });
  await prisma.bookingLock.create({
    data: {
      tutorId: "tutor_jack_po",
      startsAt: upcomingStart,
      endsAt: upcomingEnd,
      lessonId: lesson1.id,
    },
  });

  const pastStart = jst(-5, 17, 0);
  const pastEnd = addHours(pastStart, 1);
  await prisma.lesson.create({
    data: {
      id: "lesson_past_1",
      tutorId: "tutor_jack_po",
      parentId: parent.id,
      studentId: student.id,
      mode: LessonMode.ONLINE,
      status: LessonStatus.COMPLETED,
      startsAt: pastStart,
      endsAt: pastEnd,
      durationMinutes: 60,
      priceJpy: 6500,
      summaryEn:
        "Covered market failure and externalities. Practised two 10-mark questions with PEEL structure.",
      summaryJa:
        "市場の失敗と外部性を扱い、10点問題をPEEL構成で2問練習しました。",
      summaryZh:
        "讲解了市场失灵与外部性，并用 PEEL 结构练习了两道 10 分题。",
      homeworkEn: "Complete paper 1 Q3 from Nov 2022 and annotate diagrams.",
      nextStepEn: "Next lesson: elasticity applications and timed drill.",
    },
  });

  const reminderAt = addHours(upcomingStart, -24);
  const reminder = await prisma.reminderJob.create({
    data: {
      id: "reminder_upcoming_1",
      lessonId: lesson1.id,
      channel: "line",
      scheduledFor: reminderAt,
      idempotencyKey: `reminder:line:${lesson1.id}:${reminderAt.toISOString()}`,
      status: ReminderStatus.PENDING,
      nextAttemptAt: reminderAt,
    },
  });

  await prisma.notificationDelivery.create({
    data: {
      reminderJobId: reminder.id,
      channel: "line",
      status: DeliveryStatus.SENT,
      providerMessageId: "mock-line-seed-demo",
      previewEn: "Reminder: Ken's online lesson with Jack Po is tomorrow at 18:00 JST.",
      previewJa: "リマインダー：Kenさんのオンラインレッスン（Jack Po先生）は明日 18:00（日本時間）です。",
      previewZh: "提醒：Ken 与 Jack Po 的线上课程将于明天 18:00（日本时间）开始。",
      attemptedAt: addDays(new Date(), -1),
    },
  });

  // Fix: that delivery was for demo history — create a separate sent reminder for past lesson
  const pastReminderAt = addHours(pastStart, -24);
  const pastReminder = await prisma.reminderJob.create({
    data: {
      lessonId: "lesson_past_1",
      channel: "line",
      scheduledFor: pastReminderAt,
      idempotencyKey: `reminder:line:lesson_past_1:${pastReminderAt.toISOString()}`,
      status: ReminderStatus.SENT,
    },
  });
  await prisma.notificationDelivery.create({
    data: {
      reminderJobId: pastReminder.id,
      channel: "line",
      status: DeliveryStatus.SENT,
      providerMessageId: "mock-line-past",
      previewEn: "Reminder: Ken's online lesson with Jack Po is tomorrow.",
      previewJa: "リマインダー：明日レッスンがあります。",
      previewZh: "提醒：明天有课程。",
    },
  });

  const subscription = await prisma.subscription.create({
    data: {
      id: "sub_demo_1",
      parentId: parent.id,
      status: SubscriptionStatus.SIMULATED,
      planName: "Monthly Lessons",
      amountJpy: 24000,
      simulated: true,
      stripeCustomerId: "cus_demo_sakura",
      stripeSubscriptionId: "sub_demo_sakura",
      currentPeriodStart: new Date(),
      currentPeriodEnd: addDays(new Date(), 30),
    },
  });

  await prisma.payment.createMany({
    data: [
      {
        parentId: parent.id,
        subscriptionId: subscription.id,
        amountJpy: 24000,
        status: PaymentStatus.SUCCEEDED,
        simulated: true,
        paidAt: addDays(new Date(), -30),
        stripePaymentIntentId: "pi_demo_1",
      },
      {
        parentId: parent.id,
        subscriptionId: subscription.id,
        amountJpy: 24000,
        status: PaymentStatus.SUCCEEDED,
        simulated: true,
        paidAt: new Date(),
        stripePaymentIntentId: "pi_demo_2",
      },
    ],
  });

  await prisma.webhookEvent.create({
    data: {
      stripeEventId: "evt_demo_seed_1",
      type: "invoice.payment_succeeded",
      status: WebhookProcessingStatus.PROCESSED,
      payload: JSON.stringify({ object: { id: "in_demo", amount_paid: 24000 } }),
      processedAt: new Date(),
      attemptCount: 1,
    },
  });

  await prisma.auditLog.createMany({
    data: [
      {
        parentId: parent.id,
        action: "demo.seeded",
        entityType: "System",
        severity: "INFO",
        detail: JSON.stringify({ students: [student.id, student2.id], tutors: tutors.length }),
      },
      {
        parentId: parent.id,
        action: "lesson.booked",
        entityType: "Lesson",
        entityId: lesson1.id,
        severity: "INFO",
        detail: JSON.stringify({ tutorId: "tutor_jack_po" }),
      },
    ],
  });

  console.log("Seed complete:", {
    parent: parent.email,
    students: [student.name, student2.name],
    tutors: tutors.map((t) => t.slug),
    lessons: 2,
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
