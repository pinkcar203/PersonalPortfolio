export const links = {
  email: "prithikashrikannan@gmail.com",
  linkedin: "https://linkedin.com/in/prithikashri-kannan",
  github: "https://github.com/pinkcar203",
};

type Chapter = { when: string; title: string; text: string; points?: string[] };

export const story: Chapter[] = [
  {
    when: "Since Jul 2025",
    title: "AI engineer at Toku",
    text: "I build the speech and language AI behind a cloud communications platform. AI engineer since July 2026.",
    points: [
      "Took real-time call summaries and topic extraction from product spec to production.",
      "Built the services that run speech-to-text and LLM inference, with Kafka for async processing and live dashboards for latency, errors and model quality.",
      "Built fine-tuning and evaluation pipelines that check each new model against the one in production.",
      "Made a self-repairing workflow that sorts through log anomalies, suggests likely causes and runs the right regression tests.",
      "Raised automated test coverage from 5% to 55% in a month.",
    ],
  },
  {
    when: "Jan to Jun 2025",
    title: "Automation at Siemens",
    text: "Automated SAP financial reporting with Python and SQL, and built Power BI dashboards for project leads.",
  },
  {
    when: "May to Aug 2024",
    title: "Software engineering at i4 Tech",
    text: "Built a manufacturing data simulator in Python that improved predictive analytics accuracy by 25%, and delivered Mendix apps to clients.",
  },
  {
    when: "2022 to 2026",
    title: "Electrical engineering at NUS",
    text: "Bachelor of Electrical Engineering (Honours) with a minor in Computing. GPA 4.54 out of 5.",
  },
];

export const tools = [
  ["AI and ML", "PyTorch, TensorFlow, TFLite, scikit-learn, Hugging Face (Transformers, TRL), LoRA and QLoRA, DPO and RLHF, RAG, LangChain, LangGraph, LlamaIndex"],
  ["Languages", "Python, Go, TypeScript, Java, C, SQL"],
  ["Backend and data", "FastAPI, Node.js, React, React Native, Kafka, Airflow, PostgreSQL, MySQL, MongoDB, Redis, ChromaDB"],
  ["Cloud and delivery", "AWS (ECS, EC2, S3, SageMaker), Docker, Kubernetes, ArgoCD, GitHub Actions"],
  ["Watching it run", "Prometheus, Grafana, Langfuse, LangSmith, Datadog, CloudWatch"],
  ["Certificates", "AWS Cloud Practitioner, AI Singapore Foundations in AI, Mendix Rapid Developer, Bloomberg Market Concepts, Sustainable Finance (Oxford), Successful Negotiation (Michigan)"],
];
