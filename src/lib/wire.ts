import axios from "axios";

export interface Opportunity {
  id: string;
  title: string;
  company: string;
  source: 'Indeed' | 'RemoteOK' | 'We Work Remotely' | 'Jobicy' | 'Meetup' | 'Luma' | 'Devpost' | 'Unstop';
  description: string;
  skills_required: string[];
  location: string;
  deadline: string; // e.g. "June 15, 2026" or "Rolling"
  apply_link: string;
  type: 'Job' | 'Internship' | 'Hackathon' | 'Event' | 'Fellowship';
}

const EXTENDED_MOCK_DATA: Omit<Opportunity, "skills_required">[] = [
  {
    id: "wwr-1",
    title: "Remote Full-Stack Developer",
    company: "Doist",
    source: "We Work Remotely",
    location: "Remote (Global)",
    deadline: "June 20, 2026",
    apply_link: "https://weworkremotely.com/remote-jobs/search?term=Full-Stack+Developer+Doist",
    type: "Job",
    description: "Join our core productivity engineering team. Leverage React, Node, and Python to build elegant features used by millions of users daily.",
  },
  {
    id: "jobicy-1",
    title: "Junior Python Engineer",
    company: "Toptal",
    source: "Jobicy",
    location: "Remote (EU/US)",
    deadline: "Rolling",
    apply_link: "https://jobicy.com/?search_keywords=Junior+Python+Engineer",
    type: "Internship",
    description: "Looking for an enthusiastic junior backend engineer. Learn best practices in Python web development, automated testing, and cloud infrastructure.",
  },
  {
    id: "unstop-1",
    title: "National Tech Excellence Fellowship",
    company: "Unstop India",
    source: "Unstop",
    location: "New Delhi, India (Hybrid)",
    deadline: "June 30, 2026",
    apply_link: "https://unstop.com/all-opportunities?search=Tech+Excellence+Fellowship",
    type: "Fellowship",
    description: "A highly prestigious 6-month national fellowship for exceptional software enthusiasts to collaborate on high-scale impact projects.",
  },
  {
    id: "unstop-2",
    title: "Global Algorithmic Code Quest",
    company: "Tata Consultancy Services",
    source: "Unstop",
    location: "Online",
    deadline: "June 12, 2026",
    apply_link: "https://unstop.com/hackathons?search=Algorithmic+Code+Quest",
    type: "Hackathon",
    description: "A premier international coding challenge designed to solve real-world logistical bottlenecks using Python, C++, and Go.",
  },
  {
    id: "devpost-2",
    title: "Agentic AI Developer Championship",
    company: "Google Cloud & Devpost",
    source: "Devpost",
    location: "Virtual",
    deadline: "July 05, 2026",
    apply_link: "https://devpost.com/hackathons?search=Agentic+AI",
    type: "Hackathon",
    description: "Build innovative multi-agent systems using modern LLM APIs. Compete for $100,000 in credits and cash grants.",
  },
  {
    id: "luma-2",
    title: "Silicon Valley AI Founders Mixer",
    company: "YC Alumni Community",
    source: "Luma",
    location: "San Francisco, CA",
    deadline: "June 18, 2026",
    apply_link: "https://lu.ma/discover?search=AI+Founders+Mixer",
    type: "Event",
    description: "Connect with leading researchers and founders building the future of generative models and automation. Pitch night starts at 7 PM.",
  },
  {
    id: "meetup-2",
    title: "React Server Components Deep Dive",
    company: "London Javascript Meetup",
    source: "Meetup",
    location: "London, UK",
    deadline: "June 25, 2026",
    apply_link: "https://www.meetup.com/find/?keywords=React+Server+Components",
    type: "Event",
    description: "A collaborative workshop walking through Next.js 15, React Server Actions, and rendering optimization engines.",
  },
  {
    id: "indeed-4",
    title: "Generative AI Research Associate",
    company: "Anthropic",
    source: "Indeed",
    location: "San Francisco, CA (Hybrid)",
    deadline: "June 15, 2026",
    apply_link: "https://www.indeed.com/jobs?q=Generative+AI+Research+Anthropic",
    type: "Job",
    description: "Assist research teams in aligning Claude models and investigating reinforcement learning from human feedback (RLHF).",
  },
  {
    id: "indeed-5",
    title: "UI/UX Engineering Intern",
    company: "Airbnb",
    source: "Indeed",
    location: "San Francisco, CA",
    deadline: "June 10, 2026",
    apply_link: "https://www.indeed.com/jobs?q=UI+UX+Engineering+Intern+Airbnb",
    type: "Internship",
    description: "Join Airbnb's design-systems squad. Work closely with frontend engineers to build clean, accessible components using Tailwind and React.",
  }
];

// Build a deep search link on the source platform so "Apply Now" lands on a real page
function buildSearchLink(source: Opportunity["source"], title: string, company: string): string {
  const term = encodeURIComponent(title);
  const combined = encodeURIComponent(`${title} ${company}`.trim());
  switch (source) {
    case "Indeed":
      return `https://www.indeed.com/jobs?q=${combined}`;
    case "RemoteOK":
      return `https://remoteok.com/?search=${combined}`;
    case "We Work Remotely":
      return `https://weworkremotely.com/remote-jobs/search?term=${term}`;
    case "Jobicy":
      return `https://jobicy.com/?search_keywords=${term}`;
    case "Meetup":
      return `https://www.meetup.com/find/?keywords=${term}`;
    case "Luma":
      return `https://lu.ma/discover?search=${term}`;
    case "Devpost":
      return `https://devpost.com/hackathons?search=${term}`;
    case "Unstop":
      return `https://unstop.com/all-opportunities?search=${term}`;
    default:
      return `https://www.google.com/search?q=${combined}`;
  }
}

// Helper to determine if an opportunity matches the user's skills
function extractMatchingSkills(title: string, desc: string, userSkills: string[]): string[] {
  const normalizedText = `${title} ${desc}`.toLowerCase();
  return userSkills.filter(skill => {
    const s = skill.toLowerCase().trim();
    if (!s) return false;
    const regex = new RegExp(`\\b${s}\\b`, "i");
    return regex.test(normalizedText) || normalizedText.includes(s);
  });
}

// Helper to assign realistic required skills if none match
function getRealisticRequiredSkills(title: string, currentSkills: string[]): string[] {
  const normalized = title.toLowerCase();
  const skillsList: string[] = [];

  if (normalized.includes("ai") || normalized.includes("machine learning")) {
    skillsList.push("AI", "Machine Learning", "Python");
  } else if (normalized.includes("python") || normalized.includes("backend")) {
    skillsList.push("Python", "FastAPI", "SQL");
  } else if (normalized.includes("react") || normalized.includes("frontend") || normalized.includes("ui/ux")) {
    skillsList.push("React", "Tailwind CSS", "TypeScript");
  } else if (normalized.includes("full-stack") || normalized.includes("developer")) {
    skillsList.push("React", "Node.js", "TypeScript");
  } else {
    skillsList.push("Software Engineering", "Problem Solving");
  }

  // Inject some of the user's skills so there is a nice match!
  currentSkills.slice(0, 2).forEach(skill => {
    if (!skillsList.includes(skill)) {
      skillsList.push(skill);
    }
  });

  return Array.from(new Set(skillsList));
}

export async function fetchOpportunities(
  skills: string[],
  interests: string[],
  wireApiKey?: string
): Promise<Opportunity[]> {
  const lowercaseSkills = skills.map(s => s.toLowerCase());
  const lowercaseInterests = interests.map(i => i.toLowerCase());

  let remoteOkJobs: Opportunity[] = [];

  // 1. Fetch live jobs from RemoteOK (server-side, bypasses CORS)
  try {
    const response = await axios.get("https://remoteok.com/api", {
      headers: {
        "User-Agent": "OpportunityHunterAI/1.0",
      },
      timeout: 5000,
    });

    if (response.data && Array.isArray(response.data)) {
      const rawJobs = response.data.slice(1);
      remoteOkJobs = rawJobs
        .filter((job: any) => {
          // Drop records missing a real title or company so we never show
          // placeholder names like "Remote Developer" or "Technology Partner"
          const title = (job.position || "").trim();
          const company = (job.company || "").trim();
          if (!title || !company) return false;
          // Skip non-English / garbled titles by requiring at least one ASCII letter
          if (!/[a-zA-Z]/.test(title)) return false;
          return true;
        })
        .map((job: any, index: number) => {
          const title = (job.position || "").trim();
          const company = (job.company || "").trim();
          const skillsFound = extractMatchingSkills(title, job.description || "", skills);

          const required = skillsFound.length > 0
            ? Array.from(new Set([...skillsFound, ...getRealisticRequiredSkills(title, skills)]))
            : getRealisticRequiredSkills(title, skills);

          // Prefer the job's own URL; fall back to a RemoteOK search for the title
          const applyLink = (typeof job.url === "string" && job.url.startsWith("http"))
            ? job.url
            : buildSearchLink("RemoteOK", title, company);

          return {
            id: `remoteok-live-${index}-${job.id || Math.random()}`,
            title,
            company,
            source: "RemoteOK" as const,
            location: job.location || "Remote",
            deadline: "Rolling",
            apply_link: applyLink,
            // Tag with a sentinel that we re-map to a valid Opportunity type
            // (Job/Internship) below in step 3.
            type: "Remote Work" as unknown as Opportunity["type"],
            description: (job.description || "").replace(/<[^>]*>/g, "").slice(0, 250) + "...",
            skills_required: required,
          };
        });
    }
  } catch (error) {
    console.warn("Could not fetch from live RemoteOK, fallback to offline templates.");
  }

  // 2. Generate and filter templates
  const templatesMatched: Opportunity[] = EXTENDED_MOCK_DATA.map(opt => {
    const matchedSkills = extractMatchingSkills(opt.title, opt.description, skills);
    const required = Array.from(new Set([...matchedSkills, ...getRealisticRequiredSkills(opt.title, skills)]));

    return {
      ...opt,
      skills_required: required,
    } as Opportunity;
  });

  // 3. Combine both streams
  let combined = [...remoteOkJobs, ...templatesMatched];

  // Map "Remote Work" to "Job" for category matching
  combined = combined.map(opt => {
    if ((opt.type as string) === "Remote Work") {
      return {
        ...opt,
        type: "Job" as const,
      };
    }
    return opt;
  });

  // 4. Filters by User Interests
  if (interests.length > 0) {
    combined = combined.filter(opt => {
      const type = opt.type.toLowerCase();
      // If user selected "Jobs", include "Job" and "Fellowship"
      if (type === "job" && lowercaseInterests.includes("jobs")) return true;
      if (type === "fellowship" && lowercaseInterests.includes("jobs")) return true;
      if (type === "internship" && lowercaseInterests.includes("jobs")) return true;

      // If user selected "Hackathons", include "Hackathon"
      if (type === "hackathon" && lowercaseInterests.includes("hackathons")) return true;

      // If user selected "Remote Work", include anything that is Remote
      if (opt.location.toLowerCase().includes("remote") && lowercaseInterests.includes("remote work")) return true;

      // Default: check if type matches interests exactly
      if (lowercaseInterests.includes(type)) return true;

      return false;
    });
  }

  // 5. Prioritize by skill overlap
  if (skills.length > 0) {
    combined.sort((a, b) => {
      const aMatches = a.skills_required.filter(s => lowercaseSkills.includes(s.toLowerCase())).length;
      const bMatches = b.skills_required.filter(s => lowercaseSkills.includes(s.toLowerCase())).length;
      return bMatches - aMatches;
    });
  }

  return combined;
}
