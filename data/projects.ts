export type Project = {
  slug: string;
  title: string;
  summary: string;
  stack: string[];
  about: string;
  role?: string;
  built: string[];
  problem: { title: string; note: string; text: string };
  repo?: string;
  /** What goes in, what happens to it, what comes out. */
  flow: [string, string][];
  /** Section on the home page where it can be tried. */
  demo?: string;
};

export const projects: Project[] = [
  {
    slug: "fitness-companion",
    title: "Fitness Companion",
    summary: "Records your workout, counts your reps and checks your form, all on your phone.",
    stack: ["React Native", "TypeScript", "ONNX Runtime", "MediaPipe Pose", "TFLite", "expo-sqlite", "Python", "Keras", "scikit-learn", "FFmpeg", "Gemini"],
    demo: "/#demo",
    flow: [
      ["Video", "You record a set on your phone."],
      ["Features", "Each frame becomes 78 pose features."],
      ["Model", "A BiLSTM names the exercise, then a model for that exercise judges your form."],
      ["Answer", "Reps counted and form checked, without a server."],
    ],
    about:
      "A cross-platform mobile app that records your workout, classifies the exercise, counts reps, and tells you whether your form is safe, all running on your Android phone with no server needed. If you want more coaching, there is an optional Gemini mode. Built as a final-year capstone at NUS with a team of four.",
    role: "I owned the analytical engine and was responsible for integrating all four subsystems into a working product. My pipeline is the single service call that connects the vision models, the mobile UI, the database, and my own analysis code into one post-recording workflow.",
    built: [
      "BiLSTM classifiers, deployed with TFLite, that recognise seven exercises from 78 pose features",
      "A five-stage TypeScript pipeline running on-device: pose validation, temporal smoothing, angle computation, state-machine rep counting, then ML form assessment",
      "Five exercise-specific form quality models (DNN for squat, SVM for bench press, curl, deadlift and lat pulldown) trained in Python and deployed on-device with ONNX Runtime",
      "An optional coaching mode that uses Gemini with RAG for personalised feedback",
      "Singleton session management for ONNX Runtime to prevent native memory exhaustion on mobile hardware",
      "Five typed repository adapters providing the integration boundary between all subsystems through a shared SQLite database",
      "A background processing service that runs the complete pipeline with stage-level error handling and graceful degradation",
    ],
    problem: {
      title: "The hardest problem",
      note: "Why I moved pose tracking off the server",
      text: "I migrated the entire pipeline from a Python FastAPI server to on-device TypeScript between semesters, after a privacy analysis revealed that streaming pose landmarks over a network constitutes biometric data transmission. The algorithms transferred. The architecture didn’t. Every component was reimplemented from scratch in a different language, runtime and inference framework, with validated numerical equivalence to prevent training and serving skew.",
    },
  },
  {
    slug: "rec-system",
    title: "Distributed Recommendation System",
    repo: "https://github.com/pinkcar203/RecSys",
    summary: "Turns clicks, views and purchases into recommendations, then asks an LLM to re-rank them and say why.",
    stack: ["FastAPI", "Apache Kafka", "PostgreSQL", "Redis", "Groq", "llama-3.3-70b-versatile", "Docker", "Prometheus", "Grafana"],
    flow: [
      ["Events", "Clicks, views and purchases stream into Kafka."],
      ["Scores", "A consumer adds them up into a weighted score per person and item."],
      ["Model", "One LLM call re-orders the best matches."],
      ["Answer", "Each pick arrives with a short “Recommended because”."],
    ],
    about:
      "A backend that processes behavioural signals and serves real-time personalised recommendations: top-N retrieval from SQL over aggregated per-user scores, then LLM re-ranking with per-item explanations. Built to demonstrate event-driven architecture, Redis cache-aside, and a batched LLM refinement step like the re-ranking stage in RAG pipelines (not full vector or document retrieval).",
    built: [
      "Event ingestion API in FastAPI feeding a Kafka consumer that aggregates click, view and purchase signals into weighted per-user item scores stored in PostgreSQL",
      "Recommendations API serving top-N personalised results per user, queried from PostgreSQL based on aggregated signal weights",
      "Redis cache-aside layer for low-latency reads on frequently requested user recommendations",
      "LLM re-ranking via Groq that re-orders score-based SQL candidates and writes a short “Recommended because” explanation for each item",
      "Prometheus metrics on all three microservices (request rates, latency histograms, cache hit ratios and Kafka consumer lag) with a seven-panel Grafana dashboard",
    ],
    problem: {
      title: "The interesting problem",
      note: "One LLM call, however long the list",
      text: "The LLM re-ranking layer sits after retrieval, not during it. The challenge was making Llama 3 re-order candidates semantically without blowing up latency. The solution was batching all top-N candidates into a single structured prompt and parsing the re-ranked order from the response, keeping the LLM call to one per request regardless of N.",
    },
  },
];
