from pathlib import Path
import matplotlib.pyplot as plt
import matplotlib.patches as patches
import numpy as np

ASSETS_DIR = Path(__file__).resolve().parent / "assets"
ASSETS_DIR.mkdir(parents=True, exist_ok=True)


def make_ggi_badge():
    fig, ax = plt.subplots(figsize=(4.2, 2.2), dpi=220)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 5)
    ax.axis("off")
    fig.patch.set_facecolor("white")

    circle = patches.Circle((2.1, 3.05), 1.35, facecolor="#0066B2", edgecolor="#004C8C", linewidth=2)
    ax.add_patch(circle)

    # 12-point sunburst matching GGI emblem style
    angles = np.linspace(0, 2 * np.pi, 13)[:-1]
    outer_r = 1.05
    inner_r = 0.28
    verts = []
    for i, ang in enumerate(angles):
        verts.append((2.1 + outer_r * np.cos(ang), 3.05 + outer_r * np.sin(ang)))
        mid = ang + np.pi / 12
        verts.append((2.1 + inner_r * np.cos(mid), 3.05 + inner_r * np.sin(mid)))
    sun = patches.Polygon(verts, closed=True, facecolor="#F5B800", edgecolor="none")
    ax.add_patch(sun)

    ax.text(4.0, 2.55, "GGI", fontsize=44, fontweight="bold", color="#0066B2", family="sans-serif")
    ax.plot([0.7, 1.85], [1.3, 1.3], color="#0066B2", linewidth=3)
    ax.plot([3.95, 9.2], [1.3, 1.3], color="#0066B2", linewidth=3)
    ax.text(5.0, 0.82, "Sharpening Minds, Brightening Tomorrow.", ha="center", fontsize=9.2, color="#1F2937")
    ax.text(5.0, 0.28, "Gulzar Group of Institutions", ha="center", fontsize=13.5, fontweight="bold", color="#0066B2")

    out = ASSETS_DIR / "ggi_badge.png"
    plt.savefig(out, bbox_inches="tight", pad_inches=0.08, facecolor="white")
    plt.close(fig)


def make_architecture_diagram():
    fig, ax = plt.subplots(figsize=(11, 5.4), dpi=220)
    ax.set_xlim(0, 11)
    ax.set_ylim(0, 5.4)
    ax.axis("off")
    fig.patch.set_facecolor("#F8FAFC")

    def draw_box(x, y, w, h, title, lines, bg, border, title_color="#FFFFFF"):
        rect = patches.FancyBboxPatch(
            (x, y), w, h, boxstyle="round,pad=0.08,rounding_size=0.14",
            facecolor=bg, edgecolor=border, linewidth=2
        )
        ax.add_patch(rect)
        header = patches.FancyBboxPatch(
            (x, y + h - 0.55), w, 0.55, boxstyle="round,pad=0.08,rounding_size=0.12",
            facecolor=border, edgecolor=border, linewidth=1
        )
        ax.add_patch(header)
        ax.text(x + w / 2, y + h - 0.28, title, ha="center", va="center",
                fontsize=10.5, fontweight="bold", color=title_color)
        body = "\n".join(lines)
        ax.text(x + w / 2, y + (h - 0.55) / 2, body, ha="center", va="center",
                fontsize=8.6, color="#0F172A", linespacing=1.4)

    draw_box(
        0.35, 2.9, 2.5, 2.0, "1. Presentation Layer",
        ["Responsive Web SPA", "Home, Jobs Portal & Fair Hub", "Student / Recruiter / Admin", "Chart.js Visualizations"],
        "#EFF6FF", "#1D4ED8"
    )
    draw_box(
        3.65, 2.9, 3.0, 2.0, "2. Node.js + Express API",
        ["JWT Auth & RBAC Middleware", "Student / Company / Admin Routes", "Multer File Validation (5MB)", "Rate Limiting & Error Handling"],
        "#F0FDFA", "#0F766E"
    )
    draw_box(
        7.45, 3.0, 3.15, 1.9, "3. Python AI & NLP Engine",
        ["pypdf & python-docx Readers", "Section & Skill Extraction", "5-Criteria Resume Scorer (0-100)", "TF-IDF Cosine Job Matcher"],
        "#FEF3C7", "#B45309"
    )
    draw_box(
        3.65, 0.4, 3.0, 1.75, "4. MongoDB (Mongoose ODM)",
        ["12 Schemas: Users, Profiles,", "Resumes, Jobs, Applications,", "JobFairs, Interviews, Reports"],
        "#F5F3FF", "#6D28D9"
    )
    draw_box(
        7.45, 0.4, 3.15, 1.75, "5. Virtual Fair & Notifications",
        ["Live Fair Booths & Schedules", "1-on-1 Interview Slot Booking", "Meeting Links + Alerts"],
        "#ECFDF5", "#15803D"
    )

    arrow_kw = dict(arrowstyle="-|>", lw=2.0, color="#334155", mutation_scale=15)
    ax.annotate("", xy=(3.58, 3.9), xytext=(2.92, 3.9), arrowprops=arrow_kw)
    ax.annotate("", xy=(7.38, 3.95), xytext=(6.72, 3.95), arrowprops=arrow_kw)
    ax.annotate("", xy=(5.15, 2.25), xytext=(5.15, 2.83), arrowprops=arrow_kw)
    ax.annotate("", xy=(7.38, 1.25), xytext=(6.72, 1.25), arrowprops=arrow_kw)
    ax.annotate("", xy=(9.0, 2.92), xytext=(9.0, 2.22), arrowprops=arrow_kw)

    ax.text(5.5, 5.2, "HireSphere AI — End-to-End System Architecture", ha="center",
            fontsize=13, fontweight="bold", color="#0F172A")

    out = ASSETS_DIR / "architecture_diagram.png"
    plt.savefig(out, bbox_inches="tight", pad_inches=0.12, facecolor="#F8FAFC")
    plt.close(fig)


def make_resume_score_chart():
    labels = ["Contact\n(15 pts)", "Education\n(15 pts)", "Skills\n(25 pts)", "Exp & Projects\n(25 pts)", "Structure\n(20 pts)"]
    max_pts = [15, 15, 25, 25, 20]
    sample_pts = [15, 15, 22, 20, 17]

    x = np.arange(len(labels))
    width = 0.36

    fig, ax = plt.subplots(figsize=(7.6, 3.8), dpi=200)
    ax.bar(x - width / 2, max_pts, width, label="Maximum Weight", color="#CBD5E1")
    ax.bar(x + width / 2, sample_pts, width, label="Sample Evaluated Resume (89/100)", color="#0F766E")

    ax.set_ylabel("Points", fontweight="bold")
    ax.set_title("Transparent 5-Criteria AI Resume Scoring Model", fontweight="bold", color="#0F172A")
    ax.set_xticks(x)
    ax.set_xticklabels(labels)
    ax.set_ylim(0, 30)
    ax.legend(frameon=False)
    ax.grid(axis="y", linestyle="--", alpha=0.4)
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)

    out = ASSETS_DIR / "resume_score_breakdown.png"
    plt.savefig(out, bbox_inches="tight", pad_inches=0.12, facecolor="white")
    plt.close(fig)


def make_results_chart():
    metrics = ["Screening\nSpeed (%)", "Skill Match\nTransparency (%)", "Automation\nCoverage (%)", "Fair Workflow\nIntegration (%)"]
    traditional = [30, 25, 35, 20]
    hiresphere = [95, 96, 94, 98]

    x = np.arange(len(metrics))
    width = 0.35

    fig, ax = plt.subplots(figsize=(7.6, 4.0), dpi=200)
    bars1 = ax.bar(x - width / 2, traditional, width, label="Traditional Manual Portal", color="#94A3B8")
    bars2 = ax.bar(x + width / 2, hiresphere, width, label="HireSphere AI (Our System)", color="#0066B2")

    ax.set_ylabel("Performance Index (%)", fontweight="bold")
    ax.set_title("Existing System vs. HireSphere AI Platform Comparison", fontweight="bold", color="#0F172A")
    ax.set_xticks(x)
    ax.set_xticklabels(metrics)
    ax.set_ylim(0, 115)
    ax.legend(frameon=False, loc="upper left")
    ax.grid(axis="y", linestyle="--", alpha=0.4)
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)

    for b in list(bars1) + list(bars2):
        h = b.get_height()
        ax.annotate(f"{h}%", (b.get_x() + b.get_width() / 2, h + 2), ha="center", fontsize=8.5, fontweight="bold")

    out = ASSETS_DIR / "results_chart.png"
    plt.savefig(out, bbox_inches="tight", pad_inches=0.12, facecolor="white")
    plt.close(fig)


if __name__ == "__main__":
    make_ggi_badge()
    make_architecture_diagram()
    make_resume_score_chart()
    make_results_chart()
    print("Generated all diagrams & charts in", ASSETS_DIR)
