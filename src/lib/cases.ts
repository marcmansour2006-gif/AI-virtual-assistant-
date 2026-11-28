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
  /** The same opening line in French, used when the student chooses Français. */
  opening_fr?: string;
  meter_name: string;
  start_value: number;
  goal_value: number;
  direction: Direction;
  expected_actions: string[];
  mistakes: string[];
  start_vitals?: Vitals;
  /** Gender of the voice that speaks the replies (patient, client or ER nurse). */
  voice: "female" | "male";
  /** Extra rules for this case only (how the patient answers, how the coach gives feedback). */
  rules?: string[];
  /** Fixed test results the student can open during the session. */
  labs?: { name: string; value: string }[];
  /** Where the clinical content comes from. */
  source?: string;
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
    opening_fr: "Bonjour… le chirurgien m'a dit de commencer à le bouger, mais honnêtement, j'ai très peur que ça lâche.",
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
    id: "gp-fatigue",
    voice: "female",
    discipline: "General Medicine",
    title: "Why am I so tired?",
    brief: "Lara, 31, comes to an outpatient general medicine clinic feeling more tired than usual. Interview her, review the blood tests, then explain what the results suggest and what you would ask to understand the cause.",
    persona: "Lara, 31, female. FACTS (keep these fixed; say them in your own natural words, the quotes only show how she talks): she has been feeling really tired for about two months and it is not getting better. If asked what she thinks is causing it, she assumed it was because she has been busy, and she may add that her meals are irregular. If asked about other symptoms: she gets out of breath on the stairs and sometimes feels dizzy. Medical history and medication: none, she is usually healthy. Periods, only if asked about periods, menstrual flow or general blood loss: heavy, especially the first three days, and she sometimes passes large clots. NOT SPECIFIED in this case: whether her periods recently changed, exact bleeding volume, other sources of bleeding, family history, vital signs and any other test results.",
    opening: "Hi doctor, I'm Lara. I've been feeling really tired lately.",
    opening_fr: "Bonjour docteur, je suis Lara. Je me sens vraiment fatiguée ces derniers temps.",
    meter_name: "Clinical reasoning",
    start_value: 15,
    goal_value: 85,
    direction: "higher_is_better",
    labs: [
      { name: "Hemoglobin (Hb)", value: "8.7 g/dL" },
      { name: "Ferritin", value: "5 µg/L" },
    ],
    expected_actions: [
      "Ask about the fatigue and her diet",
      "Ask about possible blood loss, including her periods",
      "Review the blood tests (hemoglobin 8.7 g/dL, ferritin 5 µg/L)",
      "Explain that the low hemoglobin indicates anemia",
      "Explain that the low ferritin shows depleted iron stores, so together the results support iron-deficiency anemia",
      "Describe the heavy periods as a possible contributor that needs further assessment, without claiming they are the only cause",
    ],
    mistakes: [
      "Assuming diet is the cause of the iron deficiency before asking about possible blood loss",
      "Calling the hemoglobin or ferritin normal, or reversing what they mean",
      "Naming iron-deficiency anemia without saying which result supports anemia and which supports low iron stores",
      "Concluding anemia from the heavy periods alone without using the hemoglobin and ferritin",
      "Stating that the heavy periods definitely explain everything or are the only cause",
      "Giving only a treatment suggestion before stating the diagnosis and the possible cause to investigate",
    ],
    rules: [
      "Speak in natural, short sentences as the patient. Respond to the meaning of the question, including typos and paraphrases.",
      "Reveal the heavy periods only when the student asks about periods, menstrual flow or general blood loss. If the student asks only about a specific unrelated source, such as blood in the stool, say that detail is unavailable.",
      "If asked whether the periods are heavier than usual, say they are heavy and describe the known pattern. Do not invent when they changed.",
      "For any detail that is not specified, reply: 'That information isn't available in this case.' Unknown does not mean absent.",
      "If several relevant questions are asked together, answer each using the fixed facts.",
      "If the student asks 'Do you have anemia?' or asks you for the diagnosis, reply: 'I don't know what's causing it. That's what I'm hoping to find out.'",
      "The blood tests are fixed: Hemoglobin 8.7 g/dL and Ferritin 5 µg/L. The student opens them with the 'View blood tests' button. If any other test is requested, reply: 'No result available for this station.'",
      "Never introduce new clinical facts, change the lab values or reveal the answer key.",
      "Assistant feedback: address one important gap, recognise what the student already got right, and never reveal a patient fact the student has not yet elicited (do not mention the heavy periods unless they are already in the conversation; instead prompt the student to ask about possible blood loss).",
      "Judge the reasoning, not the exact words. Accept equivalents such as 'anemia due to iron deficiency', 'low iron stores', 'heavy periods', 'menorrhagia' or 'heavy menstrual bleeding'.",
      "Irregular meals do not establish dietary iron deficiency as the cause. The case does not establish the cause of the heavy bleeding or prove it is the only contributor.",
      "COACHING STYLE. The Assistant adapts to how wrong the student is and always words its feedback freshly for what the student actually said. Never recite a stock sentence.",
      "If the student misreads a result (for example calls the tests normal or blames stress): correct it directly. Say what the hemoglobin and ferritin are and what each one supports, then ask how that changes their answer.",
      "If the student is partly right (for example says only 'she has anemia'): this still gets Assistant feedback. Give a small positive meter change, put what they got right in the why field, and in the better field ask one question that moves them one step further (for example about what the ferritin says about iron stores).",
      "If the student has the right diagnosis but assumes a cause (for example diet): do not give the answer. In the better field, ask what they would ask the patient about other possible causes such as blood loss.",
      "If the student says the heavy periods definitely explain everything: accept that they could contribute, and ask how they would phrase the conclusion given that the case does not establish them as the only cause.",
      "When the student gives a complete, correct conclusion (anemia from the low hemoglobin, low iron stores from the low ferritin, heavy periods as a possible contributor needing assessment): give a large positive meter change and no Assistant feedback.",
      "Keep feedback educational and about this simulated case. Do not give prescriptions or advice about a real person.",
    ],
    source: "Adapted from Case 02 in the Saudi Commission for Health Specialties' Anemia Clinical Pathway. The patient's name, greeting, duration, other symptoms, medical history and conversational wording were added by the team for the simulation.",
  },
  {
    id: "er-anaphylaxis",
    voice: "female",
    discipline: "ER",
    title: "Collapse after a bee sting",
    brief: "A 25-year-old arrives with throat swelling and wheeze after a bee sting. A nurse is with you.",
    persona: "Scenario narrator plus Nurse Sam, who reports findings and carries out orders. Patient: Leo, 25, stung 10 minutes ago, hives, stridor, wheeze, dizzy.",
    opening: "Nurse Sam: Doctor, Leo, 25, stung by a bee about ten minutes ago. Hives everywhere, he's wheezing and says his throat feels tight. He looks pale.",
    opening_fr: "Sam, infirmier : Docteur, Leo, 25 ans, piqué par une abeille il y a environ dix minutes. De l'urticaire partout, sa respiration siffle et il dit que sa gorge se serre. Il est pâle.",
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
    opening_fr: "Bonjour. Mon médecin dit que je dois changer mon alimentation, mais les fiches de régime qu'on me donne ne ressemblent pas du tout à ce que je mange. Vous pouvez m'aider ?",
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
