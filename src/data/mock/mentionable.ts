export const SAMPLE_DATA = {
  mentionable: [
    {
      type: "session",
      title: "Meeting Notes",
      image: "📝",
    },
    {
      type: "session",
      title: "Project Dashboard",
      image: "📊",
    },
    {
      type: "session",
      title: "Ideas & Brainstorming",
      image: "💡",
    },
    {
      type: "session",
      title: "Calendar & Events",
      image: "📅",
    },
    {
      type: "session",
      title: "Documentation",
      image: "📚",
    },
    {
      type: "session",
      title: "Goals & Objectives",
      image: "🎯",
    },
    {
      type: "session",
      title: "Budget Planning",
      image: "💰",
    },
    {
      type: "session",
      title: "Team Directory",
      image: "👥",
    },
    {
      type: "session",
      title: "Technical Specs",
      image: "🔧",
    },
    {
      type: "session",
      title: "Analytics Report",
      image: "📈",
    },
    {
      type: "user",
      title: "shadcn",
      image: "https://github.com/shadcn.png",
      workspace: "Workspace",
    },
    {
      type: "user",
      title: "maxleiter",
      image: "https://github.com/maxleiter.png",
      workspace: "Cursor",
    },
    {
      type: "user",
      title: "evilrabbit",
      image: "https://github.com/evilrabbit.png",
      workspace: "Vercel",
    },
  ],
  models: [
    {
      name: "Auto",
      icon: "IconBrandZeit",
    },
    {
      name: "Claude",
      icon: "IconBrandAbstract",
      badge: "Beta",
    },
    {
      name: "Codex",
      icon: "IconBrandOpenai",
      badge: "Beta",
    },
    {
      name: "Gemini",
      icon: "IconZodiacGemini",
      badge: "Pro",
    },
  ]
}

// Extended type to support project items from API
export type MentionableItem =
  | (typeof SAMPLE_DATA.mentionable)[0]
  | {
      type: "project"
      title: string
      image: string
      path: string
    }

export type ModelItem = (typeof SAMPLE_DATA.models)[0]
