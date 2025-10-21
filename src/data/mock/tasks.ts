export interface Task {
  id: string;
  title: string;
  date: string;
  repository: string;
  branch: string;
  status: "open" | "merged" | "warning";
}

export const mockTasks: Task[] = [
  {
    id: "1",
    title: "feat: add iced desktop admin dashboard for channel registry",
    date: "10月1日",
    repository: "sxhxliang/ai-api-converter",
    branch: "...-desktop-app-with-iced-for-api-management-508o49",
    status: "open",
  },
  {
    id: "2",
    title: "feat: add iced desktop admin dashboard for channel registry",
    date: "10月1日",
    repository: "sxhxliang/ai-api-converter",
    branch: ".../create-desktop-app-with-iced-for-api-management",
    status: "open",
  },
  {
    id: "3",
    title: "feat: expose channel model mapping APIs",
    date: "10月1日",
    repository: "sxhxliang/ai-api-converter",
    branch: "...-model-name-mapping-in-converter_services-25k3uz",
    status: "open",
  },
  {
    id: "4",
    title: "feat: support model rename mappings in converter service",
    date: "10月1日",
    repository: "sxhxliang/ai-api-converter",
    branch: "",
    status: "merged",
  },
  {
    id: "5",
    title: "fix: mask channel API keys in converter service responses",
    date: "9月26日",
    repository: "sxhxliang/ai-api-converter",
    branch: "",
    status: "warning",
  },
  {
    id: "6",
    title: "refactor: extract Anthropic↔OpenAI conversion helpers",
    date: "9月13日",
    repository: "sxhxliang/Api-Conversion",
    branch: "",
    status: "merged",
  },
  {
    id: "7",
    title: "refactor reasoning effort logic into utility",
    date: "9月13日",
    repository: "sxhxliang/Api-Conversion",
    branch: "",
    status: "merged",
  },
];
