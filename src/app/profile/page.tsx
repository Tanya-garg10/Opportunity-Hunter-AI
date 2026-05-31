"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function ProfilePage() {
  const router = useRouter();

  // State variables for profile
  const [skills, setSkills] = useState<string[]>(["Python", "React", "AI"]);
  const [skillInput, setSkillInput] = useState("");
  const [interests, setInterests] = useState<string[]>(["Jobs", "Hackathons", "Remote Work"]);
  const [wireApiKey, setWireApiKey] = useState("");
  const [cerebrasApiKey, setCerebrasApiKey] = useState("");
  const [showWireKey, setShowWireKey] = useState(false);
  const [showCerebrasKey, setShowCerebrasKey] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedSkills = localStorage.getItem("oh_skills");
      const savedInterests = localStorage.getItem("oh_interests");
      const savedWireKey = localStorage.getItem("oh_wire_key");
      const savedCerebrasKey = localStorage.getItem("oh_cerebras_key");

      if (savedSkills) setSkills(JSON.parse(savedSkills));
      if (savedInterests) setInterests(JSON.parse(savedInterests));
      if (savedWireKey) setWireApiKey(savedWireKey);
      if (savedCerebrasKey) setCerebrasApiKey(savedCerebrasKey);
    }
  }, []);

  // Handle skill adding
  const addSkill = (skill: string) => {
    const trimmed = skill.trim();
    if (trimmed && !skills.some(s => s.toLowerCase() === trimmed.toLowerCase())) {
      setSkills([...skills, trimmed]);
    }
    setSkillInput("");
  };

  const handleSkillKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addSkill(skillInput);
    }
  };

  const removeSkill = (indexToRemove: number) => {
    setSkills(skills.filter((_, idx) => idx !== indexToRemove));
  };

  // Handle interest toggling
  const toggleInterest = (interest: string) => {
    if (interests.includes(interest)) {
      setInterests(interests.filter(i => i !== interest));
    } else {
      setInterests([...interests, interest]);
    }
  };

  // Handle save
  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (typeof window !== "undefined") {
      localStorage.setItem("oh_skills", JSON.stringify(skills));
      localStorage.setItem("oh_interests", JSON.stringify(interests));
      localStorage.setItem("oh_wire_key", wireApiKey);
      localStorage.setItem("oh_cerebras_key", cerebrasApiKey);
    }

    setIsSaved(true);
    setTimeout(() => {
      setIsSaved(false);
      router.push("/dashboard");
    }, 1500);
  };

  const interestOptions = ["Jobs", "Hackathons", "Remote Work"];

  return (
    <div className="profile-container">
      <div className="glass-card profile-card">
        <h1
          className="hero-title"
          style={{
            fontSize: "2rem",
            textAlign: "center",
            marginBottom: "0.5rem"
          }}
        >
          Customize Your <span className="gradient-text">AI Agent Profile</span>
        </h1>
        <p
          style={{
            color: "var(--text-muted)",
            textAlign: "center",
            marginBottom: "2.5rem",
            fontSize: "0.95rem"
          }}
        >
          Configure your capabilities, career aspirations, and API integrations to tailor the hunter algorithms.
        </p>

        <form onSubmit={handleSave}>
          {/* Skills Tag Input */}
          <div className="form-group">
            <label className="form-label">Core Technical Skills</label>
            <div className="form-desc">
              Type a skill (e.g. Python, React, PyTorch) and press <kbd style={{ background: "rgba(255,255,255,0.1)", padding: "2px 5px", borderRadius: "3px" }}>Enter</kbd> or <kbd style={{ background: "rgba(255,255,255,0.1)", padding: "2px 5px", borderRadius: "3px" }}>comma</kbd>.
            </div>
            <div className="tags-wrapper">
              {skills.map((skill, index) => (
                <span key={index} className="tag-badge">
                  {skill}
                  <button
                    type="button"
                    className="tag-close"
                    onClick={() => removeSkill(index)}
                    aria-label={`Remove ${skill}`}
                  >
                    &times;
                  </button>
                </span>
              ))}
              <input
                type="text"
                placeholder={skills.length === 0 ? "e.g. Python, React, AI" : "Add more..."}
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={handleSkillKeyDown}
                onBlur={() => addSkill(skillInput)}
                className="tag-input"
              />
            </div>
          </div>

          {/* Interests Toggle Choice Buttons */}
          <div className="form-group">
            <label className="form-label">Opportunities of Interest</label>
            <div className="form-desc">Select the types of postings your agent will track.</div>
            <div className="toggle-grid">
              {interestOptions.map((option) => {
                const isActive = interests.includes(option);
                return (
                  <div
                    key={option}
                    onClick={() => toggleInterest(option)}
                    className={`glass-card toggle-card ${isActive ? "active" : ""}`}
                  >
                    <div className="toggle-indicator"></div>
                    <span style={{ fontWeight: 600, fontSize: "0.95rem" }}>{option}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* API Keys Configuration */}
          <div className="form-group" style={{ marginTop: "3rem", borderTop: "1px solid rgba(255,255,255,0.05)", paddingTop: "2rem" }}>
            <h3 className="profile-section-title">🔌 Developer Integrations</h3>
            <div className="form-desc" style={{ marginBottom: "1.5rem" }}>
              API Keys are securely stored in your browser&apos;s local storage and used directly to communicate with web services.
            </div>

            {/* Wire Key */}
            <div style={{ marginBottom: "1.5rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                <label className="form-label" style={{ marginBottom: 0, fontSize: "0.9rem" }}>Anakin.io Wire API Key</label>
                <button
                  type="button"
                  onClick={() => setShowWireKey(!showWireKey)}
                  style={{ background: "none", border: "none", color: "var(--accent-purple)", cursor: "pointer", fontSize: "0.8rem", fontWeight: 600 }}
                >
                  {showWireKey ? "Hide Key" : "Show Key"}
                </button>
              </div>
              <input
                type={showWireKey ? "text" : "password"}
                placeholder="Enter your Anakin.io API Key..."
                value={wireApiKey}
                onChange={(e) => setWireApiKey(e.target.value)}
                className="input-text"
              />
            </div>

            {/* Cerebras Key */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                <label className="form-label" style={{ marginBottom: 0, fontSize: "0.9rem" }}>Cerebras API Key (Optional)</label>
                <button
                  type="button"
                  onClick={() => setShowCerebrasKey(!showCerebrasKey)}
                  style={{ background: "none", border: "none", color: "var(--accent-purple)", cursor: "pointer", fontSize: "0.8rem", fontWeight: 600 }}
                >
                  {showCerebrasKey ? "Hide Key" : "Show Key"}
                </button>
              </div>
              <input
                type={showCerebrasKey ? "text" : "password"}
                placeholder="Enter Cerebras API Key (falls back to heuristic engine if blank)..."
                value={cerebrasApiKey}
                onChange={(e) => setCerebrasApiKey(e.target.value)}
                className="input-text"
              />
            </div>
          </div>

          {/* Action buttons */}
          <div style={{ display: "flex", gap: "1rem", justifyContent: "flex-end", marginTop: "3rem" }}>
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={skills.length === 0 || interests.length === 0}
            >
              Save &amp; Active Hunter
            </button>
          </div>
        </form>

        {isSaved && (
          <div
            style={{
              position: "fixed",
              bottom: "2rem",
              right: "2rem",
              background: "var(--green-gradient)",
              color: "white",
              padding: "1rem 2rem",
              borderRadius: "8px",
              boxShadow: "0 10px 25px rgba(16, 185, 129, 0.4)",
              fontWeight: 600,
              zIndex: 1000,
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
            }}
          >
            ✓ Profile synchronized! Deploying agents...
          </div>
        )}
      </div>
    </div>
  );
}
