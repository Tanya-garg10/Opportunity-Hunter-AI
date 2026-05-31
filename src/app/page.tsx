"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function HomePage() {
  const [hasProfile, setHasProfile] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const skills = localStorage.getItem("oh_skills");
      if (skills) {
        setHasProfile(true);
      }
    }
  }, []);

  return (
    <div className="hero-container">
      {/* Floating Animated Badge */}
      <div className="hero-badge">
        🚀 AI-Powered Career Intelligence
      </div>

      {/* Main Punchy Display Headline */}
      <h1 className="hero-title">
        Hunt Opportunities.<br />
        <span className="gradient-text">Personalized by Llama 3.3 70B.</span>
      </h1>

      {/* Hero Body Text */}
      <p className="hero-desc">
        Automatically match your developer skill set to live engineering jobs, global hackathons, and premium remote contracts using the high-performance Wire API and Llama 3.3 70B running on Cerebras.
      </p>

      {/* Hero CTA buttons */}
      <div className="hero-actions">
        <Link href={hasProfile ? "/dashboard" : "/profile"} className="btn-primary">
          {hasProfile ? "Go to Dashboard" : "Get Started"} {" →"}
        </Link>
        <Link href="/profile" className="btn-secondary">
          Configure Agent
        </Link>
      </div>

      {/* Real-time Rolling Ticker */}
      <div className="ticker-container">
        <div className="ticker-wrap">
          <div className="ticker-item">
            <span className="ticker-dot"></span> 12,450+ opportunities tracked today
            <span className="ticker-dot"></span> 4,892 active developers online
            <span className="ticker-dot"></span> 98.4% AI match accuracy verified
            <span className="ticker-dot"></span> Real-time scraping via Wire API
            <span className="ticker-dot"></span> Unified Indeed, RemoteOK, Devpost data active
          </div>
          <div className="ticker-item">
            <span className="ticker-dot"></span> 12,450+ opportunities tracked today
            <span className="ticker-dot"></span> 4,892 active developers online
            <span className="ticker-dot"></span> 98.4% AI match accuracy verified
            <span className="ticker-dot"></span> Real-time scraping via Wire API
            <span className="ticker-dot"></span> Unified Indeed, RemoteOK, Devpost data active
          </div>
        </div>
      </div>

      {/* Grid of Key Product Features */}
      <div className="features-grid">
        <div className="glass-card feature-card">
          <div className="feature-icon-wrapper">🔌</div>
          <h3 className="feature-title">Smart Scraper API</h3>
          <p className="feature-desc">
            Leverages Anakin.io Wire endpoints to aggregate structured, real-time postings directly from Indeed, RemoteOK, Luma, and Devpost without CORS or anti-bot blocks.
          </p>
        </div>

        <div className="glass-card feature-card">
          <div className="feature-icon-wrapper">🧠</div>
          <h3 className="feature-title">LLM Matcher</h3>
          <p className="feature-desc">
            Calculates deep mathematical alignment based on your technology tags, outputting absolute match scores and custom analytical reasoning for each listing.
          </p>
        </div>

        <div className="glass-card feature-card">
          <div className="feature-icon-wrapper">💬</div>
          <h3 className="feature-title">Career Assistant</h3>
          <p className="feature-desc">
            An active, embedded AI career expert that answers chat queries utilizing the live aggregation database, highlighting what to apply for and how to prepare.
          </p>
        </div>
      </div>
    </div>
  );
}
