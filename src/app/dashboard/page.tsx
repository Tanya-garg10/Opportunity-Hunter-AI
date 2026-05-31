"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import axios from "axios";
import { Opportunity } from "@/lib/wire";

interface EnrichedOpportunity extends Opportunity {
  matchScore: number;
  matchReason: string;
}

interface ChatMessage {
  role: "user" | "model";
  content: string;
}

export default function DashboardPage() {
  // Profile State
  const [skills, setSkills] = useState<string[]>([]);
  const [interests, setInterests] = useState<string[]>([]);
  const [wireApiKey, setWireApiKey] = useState("");
  const [cerebrasApiKey, setCerebrasApiKey] = useState("");
  const [hasProfile, setHasProfile] = useState(false);
  const [isProfileLoaded, setIsProfileLoaded] = useState(false);

  // Opportunities State
  const [opportunities, setOpportunities] = useState<EnrichedOpportunity[]>([]);
  const [isLoadingOpps, setIsLoadingOpps] = useState(true);
  const [oppsError, setOppsError] = useState("");

  // Chat State
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [isSendingChat, setIsSendingChat] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const chatInputRef = useRef<HTMLInputElement>(null);
  const chatCardRef = useRef<HTMLDivElement>(null);

  // 1. Load Profile from localStorage
  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedSkills = localStorage.getItem("oh_skills");
      const savedInterests = localStorage.getItem("oh_interests");
      const savedWireKey = localStorage.getItem("oh_wire_key") || "";
      const savedCerebrasKey = localStorage.getItem("oh_cerebras_key") || "";

      if (savedSkills && savedInterests) {
        const parsedSkills = JSON.parse(savedSkills);
        const parsedInterests = JSON.parse(savedInterests);

        setSkills(parsedSkills);
        setInterests(parsedInterests);
        setWireApiKey(savedWireKey);
        setCerebrasApiKey(savedCerebrasKey);
        setHasProfile(true);

        // Load Opportunities
        loadOpportunities(parsedSkills, parsedInterests, savedWireKey, savedCerebrasKey);

        // Initialize Chat greeting
        setChatHistory([
          {
            role: "model",
            content: `Hello! I'm your **Opportunity Hunter AI Assistant**.\n\nI have matched your skills (**${parsedSkills.join(", ")}**) against live jobs and hackathons. What should we explore first? You can ask me: \n- *"What should I apply for?"*\n- *"What is a roadmap for these roles?"*`,
          },
        ]);
      } else {
        setHasProfile(false);
        setIsLoadingOpps(false);
      }
      setIsProfileLoaded(true);
    }
  }, []);

  // Scroll chat container internally to bottom on new messages (prevents jumping the entire page viewport)
  useEffect(() => {
    const chatContainer = chatEndRef.current?.parentElement;
    if (chatContainer) {
      chatContainer.scrollTo({
        top: chatContainer.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [chatHistory, isSendingChat]);

  // 2. Fetch matched opportunities from server API
  const loadOpportunities = async (
    userSkills: string[],
    userInterests: string[],
    wKey: string,
    gKey: string
  ) => {
    setIsLoadingOpps(true);
    setOppsError("");
    try {
      const response = await axios.post("/api/opportunities", {
        skills: userSkills,
        interests: userInterests,
        wireApiKey: wKey,
        cerebrasApiKey: gKey,
      });

      if (response.data && response.data.opportunities) {
        setOpportunities(response.data.opportunities);
      } else {
        setOppsError("No opportunities returned. Try adjusting your skills.");
      }
    } catch (err: any) {
      console.error(err);
      setOppsError("Failed to fetch opportunities. Please check your connection or API keys.");
    } finally {
      setIsLoadingOpps(false);
    }
  };

  // 3. Handle Send Chat Message
  const handleSendChat = async (e?: React.FormEvent, textOverride?: string) => {
    if (e) e.preventDefault();

    const textToSend = textOverride || chatInput;
    if (!textToSend.trim() || isSendingChat) return;

    const userMsg: ChatMessage = { role: "user", content: textToSend };
    const updatedHistory = [...chatHistory, userMsg];

    setChatHistory(updatedHistory);
    setChatInput("");
    setIsSendingChat(true);

    try {
      const response = await axios.post("/api/chat", {
        chatHistory: updatedHistory,
        skills,
        interests,
        opportunities,
        cerebrasApiKey,
      });

      if (response.data && response.data.reply) {
        setChatHistory([
          ...updatedHistory,
          { role: "model", content: response.data.reply },
        ]);
      }
    } catch (error) {
      console.error("Chat failed:", error);
      setChatHistory([
        ...updatedHistory,
        {
          role: "model",
          content: "Sorry, I ran into a connection glitch. Let me try again in a bit!",
        },
      ]);
    } finally {
      setIsSendingChat(false);
    }
  };

  // 4. "Ask AI about this" deep integration
  const askAIAnyway = (oppTitle: string, company: string) => {
    const promptText = `Can you tell me about the "${oppTitle}" role at "${company}" and why I am a good match?`;

    // Smoothly bring the assistant chat card into view so the user
    // can see the message land and the reply stream in.
    if (chatCardRef.current) {
      chatCardRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    // Focus chat input after the scroll begins, without re-jumping the page
    setTimeout(() => {
      chatInputRef.current?.focus({ preventScroll: true });
    }, 350);

    // Trigger message send
    handleSendChat(undefined, promptText);
  };

  // Helper to parse simple markdown bold, links, lists and headers for chat bubbles
  const renderMarkdown = (text: string) => {
    // Escape HTML tags to prevent XSS
    let escaped = text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

    // Headings (e.g. ### Title)
    escaped = escaped.replace(/^### (.*$)/gim, '<h4 style="margin-top:0.75rem;margin-bottom:0.25rem;font-family:var(--font-display);font-weight:700;color:var(--text-primary);">$1</h4>');
    escaped = escaped.replace(/^## (.*$)/gim, '<h3 style="margin-top:1rem;margin-bottom:0.5rem;font-family:var(--font-display);font-weight:700;color:var(--text-primary);">$1</h3>');

    // Bold (**text** or *text*)
    escaped = escaped.replace(/\*\*(.*?)\*\*/g, '<strong style="color:var(--text-primary);font-weight:600;">$1</strong>');
    escaped = escaped.replace(/\*(.*?)\*/g, '<strong style="color:var(--text-primary);font-weight:600;">$1</strong>');

    // Unordered lists (- item or * item)
    escaped = escaped.replace(/^\s*[\-\*]\s+(.*$)/gim, '<li style="margin-left:1rem;margin-bottom:0.2rem;list-style-type:disc;">$1</li>');

    // Numbered lists (1. item)
    escaped = escaped.replace(/^\s*\d+\.\s+(.*$)/gim, '<li style="margin-left:1rem;margin-bottom:0.2rem;list-style-type:decimal;">$1</li>');

    // Line breaks
    escaped = escaped.replace(/\n/g, "<br />");

    return <div dangerouslySetInnerHTML={{ __html: escaped }} />;
  };

  // Render Setup Profile redirect if no profile is loaded
  if (isProfileLoaded && !hasProfile) {
    return (
      <div className="profile-container" style={{ marginTop: "6rem" }}>
        <div className="glass-card profile-card" style={{ textAlign: "center" }}>
          <div className="feature-icon-wrapper" style={{ margin: "0 auto 1.5rem auto", fontSize: "2rem" }}>📊</div>
          <h2 className="hero-title" style={{ fontSize: "2rem" }}>Configure Your Hunt</h2>
          <p style={{ color: "var(--text-muted)", marginBottom: "2rem" }}>
            You haven&apos;t set up your technical profile yet. Enter your skills and interests to launch the opportunity scraper.
          </p>
          <Link href="/profile" className="btn-primary">
            Setup Profile Now &rarr;
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      {/* Left Sidebar: Profile Snapshot & AI Assistant */}
      <aside className="dashboard-sidebar">

        {/* Profile Snapshot Card */}
        <div className="glass-card profile-snapshot">
          <h3 className="profile-section-title">
            <span>👤 Candidate Profile</span>
          </h3>

          <div style={{ marginBottom: "1rem" }}>
            <div style={{ fontSize: "0.8rem", color: "var(--text-dim)", textTransform: "uppercase", fontWeight: 700, marginBottom: "0.25rem" }}>
              Active Skills
            </div>
            <div className="profile-snapshot-tags">
              {skills.map((skill) => (
                <span key={skill} className="snapshot-tag">
                  {skill}
                </span>
              ))}
            </div>
          </div>

          <div style={{ marginBottom: "1.5rem" }}>
            <div style={{ fontSize: "0.8rem", color: "var(--text-dim)", textTransform: "uppercase", fontWeight: 700, marginBottom: "0.25rem" }}>
              Tracked Domains
            </div>
            <div className="profile-snapshot-tags">
              {interests.map((interest) => (
                <span key={interest} className="snapshot-tag" style={{ borderColor: "rgba(6,182,212,0.3)", color: "var(--accent-cyan)" }}>
                  {interest}
                </span>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", gap: "0.5rem", borderTop: "1px solid rgba(255,255,255,0.05)", paddingTop: "1rem" }}>
            <Link href="/profile" className="btn-secondary" style={{ flex: 1, padding: "0.5rem", fontSize: "0.85rem" }}>
              Edit Profile
            </Link>
            <button
              onClick={() => loadOpportunities(skills, interests, wireApiKey, cerebrasApiKey)}
              className="btn-primary"
              style={{ flex: 1, padding: "0.5rem", fontSize: "0.85rem" }}
              disabled={isLoadingOpps}
            >
              Sync Scraper
            </button>
          </div>
        </div>

        {/* AI Career Assistant Chat Box */}
        <div ref={chatCardRef} className="glass-card assistant-chat">
          <div className="chat-header">
            <div className="chat-pulse-dot"></div>
            <div className="chat-title">AI Career Assistant</div>
          </div>

          <div className="chat-messages">
            {chatHistory.map((msg, index) => (
              <div
                key={index}
                className={`chat-message ${msg.role === "user" ? "message-user" : "message-ai"}`}
              >
                {msg.role === "user" ? msg.content : renderMarkdown(msg.content)}
              </div>
            ))}

            {isSendingChat && (
              <div className="chat-message message-ai" style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.5rem 1rem" }}>
                <span className="spinner" style={{ width: "16px", height: "16px", borderWidth: "2px" }}></span>
                Thinking...
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <form onSubmit={(e) => handleSendChat(e)} className="chat-input-area">
            <input
              ref={chatInputRef}
              type="text"
              placeholder="Ask advice on matches..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              className="chat-input"
              disabled={isSendingChat}
            />
            <button type="submit" className="btn-send" disabled={isSendingChat || !chatInput.trim()}>
              &gt;
            </button>
          </form>
        </div>
      </aside>

      {/* Right Column: Matched Opportunities Grid */}
      <section className="dashboard-content">
        <div className="dashboard-section-header">
          <div>
            <h2 className="dashboard-title">Recommended Opportunities</h2>
            <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
              Matches computed using your AI profile and aggregate Wire pipelines.
            </p>
          </div>
        </div>

        {/* Post Post Grid */}
        {isLoadingOpps ? (
          <div className="glass-card loading-container">
            <div className="spinner"></div>
            <p style={{ fontWeight: 600 }}>Syncing Wire scraping pipelines &amp; running Cerebras inference...</p>
          </div>
        ) : oppsError ? (
          <div className="glass-card" style={{ padding: "3rem", textAlign: "center", color: "var(--accent-pink)" }}>
            ⚠️ {oppsError}
          </div>
        ) : opportunities.length === 0 ? (
          <div className="glass-card" style={{ padding: "3rem", textAlign: "center", color: "var(--text-muted)" }}>
            No listings matched your criteria. Try adding more skills or widening your interests!
          </div>
        ) : (
          <div className="opportunities-grid">
            {opportunities.map((opp) => {
              const score = opp.matchScore || 50;

              // SVG Gauge circle calculations
              const radius = 28;
              const circumference = 2 * Math.PI * radius;
              const strokeDashoffset = circumference - (score / 100) * circumference;

              // Gauge ring color logic
              let scoreColor = "var(--accent-purple)";
              if (score >= 90) scoreColor = "var(--accent-green)";
              else if (score < 70) scoreColor = "var(--accent-yellow)";

              return (
                <article key={opp.id} className="glass-card opportunity-card">
                  {/* Gauge indicator */}
                  <div className="match-meter-container">
                    <svg className="match-meter-svg">
                      <circle className="match-meter-bg" cx="36" cy="36" r={radius} />
                      <circle
                        className="match-meter-fill"
                        cx="36"
                        cy="36"
                        r={radius}
                        style={{
                          stroke: scoreColor,
                          strokeDasharray: circumference,
                          strokeDashoffset: strokeDashoffset,
                        }}
                      />
                    </svg>
                    <span className="match-meter-text" style={{ color: scoreColor }}>
                      {score}%
                    </span>
                  </div>

                  {/* Details */}
                  <div className="opp-details">
                    <div className="opp-meta">
                      <span className="opp-company">{opp.company}</span>
                      <span>•</span>
                      <span>📍 {opp.location}</span>
                      <span>•</span>
                      <span className="opp-source-tag">{opp.source}</span>
                    </div>

                    <h3 className="opp-title">{opp.title}</h3>

                    {/* Cerebras LLM match rationale */}
                    <div className="opp-reason" style={{ borderColor: scoreColor }}>
                      {opp.matchReason}
                    </div>

                    <div className="opp-tags">
                      <span className="opp-tag" style={{ background: "rgba(255,255,255,0.03)", color: "var(--text-muted)", borderColor: "rgba(255,255,255,0.08)" }}>
                        {opp.type}
                      </span>
                      {(opp.skills_required ?? []).map((s) => (
                        <span key={s} className="opp-tag">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Context actions */}
                  <div className="opp-actions">
                    <a
                      href={opp.apply_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary"
                      style={{ fontSize: "0.85rem", padding: "0.6rem 1rem", minWidth: "110px" }}
                    >
                      Apply Now
                    </a>
                    <button
                      onClick={() => askAIAnyway(opp.title, opp.company)}
                      className="btn-secondary"
                      style={{ fontSize: "0.85rem", padding: "0.6rem 1rem", minWidth: "110px" }}
                    >
                      Ask Assistant
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
