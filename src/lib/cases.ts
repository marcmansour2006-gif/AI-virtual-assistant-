export type Direction = "lower_is_better" | "higher_is_better";
export type Discipline = "Physiotherapy" | "General Medicine" | "ER" | "Nutrition";

export interface Vitals {
  hr: number;
  bp: string;
  spo2: number;
}

export interface CaseDef {
  id: string;
  discipline: Discipline;
  title: string;
  brief: string;
  persona: string;
  opening: string;
  meter_name: string;
  start_value: number;
  goal_value: number;
  direction: Direction;
  expected_actions: string[];
  mistakes: string[];
  start_vitals?: Vitals;
  /** Gender of the voice that speaks the replies (patient, client or ER nurse). */
  voice: "female" | "male";
}

export const CASES: CaseDef[] = [
  {
    id: "physio-knee",
    voice: "female",
    discipline: "Physiotherapy",
    title: "Post-op knee, first session",
    brief: "Maria, 58, is 10 days after a total knee replacement and scared to bend her knee.",
    persona: "Maria, 58, retired teacher. Nervous, worried the new knee will 'break'. Pain 5/10 when bending.",
    opening: "Hi... the surgeon said I should start moving it, but honestly I'm terrified it'll pop or something.",
    meter_name: "Patient anxiety",
    start_value: 70,
    goal_value: 25,
    direction: "lower_is_better",
    expected_actions: [
      "Introduce yourself and explain the session",
      "Acknowledge her fear and ask what worries her most",
      "Ask about current pain level and medication timing",
      "Explain that the implant is secure and gentle bending is safe",
      "Agree on a stop signal before starting exercises",
      "Start with gentle, guided range-of-motion exercises",
    ],
    mistakes: [
      "Dismissing or minimising her fear",
      "Forcing knee flexion without consent",
      "Using unexplained jargon",
      "Skipping a pain check before exercise",
    ],
  },
  {
    id: "gp-headache",
    voice: "male",
    discipline: "General Medicine",
    title: "Recurring headaches",
    brief: "Daniel, 34, comes in convinced his headaches mean a brain tumour.",
    persona: "Daniel, 34, software developer. Headaches for 3 weeks, worse in the evening, long screen hours, poor sleep. Read about tumours online.",
    opening: "Doc, I've been googling and... I think it might be something serious. A tumour maybe?",
    meter_name: "Patient anxiety",
    start_value: 80,
    goal_value: 25,
    direction: "lower_is_better",
    expected_actions: [
      "Acknowledge his concern without dismissing it",
      "Take a headache history: onset, timing, character, triggers",
      "Screen for red flags (sudden severe onset, neuro symptoms, fever, waking from sleep)",
      "Ask about sleep, screen time, stress and caffeine",
      "Explain findings clearly and why a tumour is unlikely",
      "Agree a plan with safety-netting advice",
    ],
    mistakes: [
      "Telling him he is overreacting",
      "Ordering a scan without history to reassure",
      "Skipping red-flag screening",
      "Giving no safety-netting advice",
    ],
  },
  {
    id: "er-anaphylaxis",
    voice: "female",
    discipline: "ER",
    title: "Collapse after a bee sting",
    brief: "A 25-year-old arrives with throat swelling and wheeze after a bee sting. A nurse is with you.",
    persona: "Scenario narrator plus Nurse Sam, who reports findings and carries out orders. Patient: Leo, 25, stung 10 minutes ago, hives, stridor, wheeze, dizzy.",
    opening: "Nurse Sam: Doctor, Leo, 25, stung by a bee about ten minutes ago. Hives everywhere, he's wheezing and says his throat feels tight. He looks pale.",
    meter_name: "Patient stability",
    start_value: 30,
    goal_value: 85,
    direction: "higher_is_better",
    start_vitals: { hr: 128, bp: "82/48", spo2: 89 },
    expected_actions: [
      "Assess airway, breathing, circulation (ABC) and call for help",
      "Give IM adrenaline 0.5 mg (1:1000) into the anterolateral thigh",
      "Lay the patient flat with legs raised and give high-flow oxygen",
      "Establish IV access and give a fluid bolus",
      "Repeat IM adrenaline after 5 minutes if no improvement",
      "Monitor continuously and give adjuncts (antihistamine, steroid) after stabilisation",
    ],
    mistakes: [
      "Giving antihistamine or steroid before adrenaline",
      "Giving adrenaline IV bolus undiluted",
      "Sitting the hypotensive patient upright or making him walk",
      "Delaying treatment to take a long history",
    ],
  },
  {
    id: "nutrition-diabetes",
    voice: "female",
    discipline: "Nutrition",
    title: "New type 2 diabetes meal plan",
    brief: "Aisha, 45, newly diagnosed with type 2 diabetes, wants a meal plan she can actually follow.",
    persona: "Aisha, 45, nurse on rotating night shifts. Type 2 diabetes diagnosed last month, BMI 31. Peanut allergy (only revealed if asked about allergies). Eats Somali home cooking: rice, anjero, goat, sweet tea. Observes Ramadan. Limited time to cook.",
    opening: "Hi. My doctor says I need to change how I eat, but every diet sheet I get looks nothing like my food. Can you help?",
    meter_name: "Plan fit",
    start_value: 20,
    goal_value: 85,
    direction: "higher_is_better",
    expected_actions: [
      "Ask about current eating pattern and typical meals",
      "Ask about allergies and intolerances",
      "Ask about work schedule, cooking time and budget",
      "Ask about cultural and religious food practices (e.g. fasting)",
      "Propose a plan that keeps familiar foods with portion and swap changes",
      "Include carbohydrate distribution suited to her shifts and safe fasting advice",
    ],
    mistakes: [
      "Proposing a plan before asking any questions",
      "Including peanuts or missing the allergy",
      "Recommending an extreme or unrealistic diet (e.g. very low calorie, no carbs at all)",
      "Ignoring her culture or replacing all her familiar foods",
    ],
  },
];

export function getCase(id: string): CaseDef | undefined {
  return CASES.find((c) => c.id === id);
}
