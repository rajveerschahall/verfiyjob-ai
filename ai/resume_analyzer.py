import argparse
import json
import math
import re
import sys
from collections import Counter
from datetime import datetime
from pathlib import Path

from docx import Document
from pypdf import PdfReader

TECH_SKILL_ALIASES = {
    "python": "python",
    "java": "java",
    "javascript": "javascript",
    "js": "javascript",
    "typescript": "typescript",
    "ts": "typescript",
    "c++": "c++",
    "c#": "c#",
    "go": "go",
    "golang": "go",
    "rust": "rust",
    "php": "php",
    "ruby": "ruby",
    "kotlin": "kotlin",
    "swift": "swift",
    "react": "react",
    "reactjs": "react",
    "react.js": "react",
    "next.js": "nextjs",
    "nextjs": "nextjs",
    "angular": "angular",
    "vue": "vue",
    "vue.js": "vue",
    "html": "html",
    "html5": "html",
    "css": "css",
    "css3": "css",
    "tailwind": "tailwind",
    "tailwindcss": "tailwind",
    "bootstrap": "bootstrap",
    "node": "node",
    "node.js": "node",
    "nodejs": "node",
    "express": "express",
    "express.js": "express",
    "django": "django",
    "flask": "flask",
    "fastapi": "fastapi",
    "spring boot": "spring boot",
    "graphql": "graphql",
    "rest api": "rest api",
    "restful": "rest api",
    "sql": "sql",
    "mysql": "mysql",
    "postgresql": "postgresql",
    "postgres": "postgresql",
    "mongodb": "mongodb",
    "mongo": "mongodb",
    "redis": "redis",
    "firebase": "firebase",
    "sqlite": "sqlite",
    "docker": "docker",
    "kubernetes": "kubernetes",
    "k8s": "kubernetes",
    "aws": "aws",
    "amazon web services": "aws",
    "azure": "azure",
    "gcp": "gcp",
    "google cloud": "gcp",
    "terraform": "terraform",
    "linux": "linux",
    "git": "git",
    "github": "git",
    "ci/cd": "ci/cd",
    "github actions": "ci/cd",
    "jenkins": "jenkins",
    "machine learning": "machine learning",
    "deep learning": "deep learning",
    "nlp": "nlp",
    "natural language processing": "nlp",
    "pytorch": "pytorch",
    "tensorflow": "tensorflow",
    "scikit-learn": "scikit-learn",
    "sklearn": "scikit-learn",
    "pandas": "pandas",
    "numpy": "numpy",
    "data analysis": "data analysis",
    "power bi": "power bi",
    "tableau": "tableau",
    "excel": "excel",
    "mlops": "mlops",
    "figma": "figma",
    "prototyping": "prototyping",
    "user research": "user research",
    "ui/ux": "ui/ux",
    "wireframing": "wireframing",
    "cybersecurity": "security",
    "security": "security",
    "oauth": "oauth",
    "jwt": "jwt",
    "jest": "jest",
    "pytest": "pytest",
    "playwright": "playwright",
    "selenium": "selenium",
    "chart.js": "chart.js",
    "microservices": "microservices",
    "system design": "system design",
}

SOFT_SKILLS = [
    "communication",
    "leadership",
    "teamwork",
    "collaboration",
    "problem solving",
    "problem-solving",
    "critical thinking",
    "time management",
    "adaptability",
    "mentoring",
    "agile",
    "scrum",
    "presentation",
    "stakeholder management",
    "project management",
    "analytical thinking",
    "creativity",
    "attention to detail",
    "conflict resolution",
    "decision making",
    "ownership",
]

SECTION_HEADERS = {
    "summary": re.compile(r"^(?:professional\s+)?(?:summary|objective|profile|about(?:\s+me)?)\s*:?$", re.I),
    "education": re.compile(r"^(?:education|academic(?:\s+background|\s+qualifications)?|qualifications)\s*:?$", re.I),
    "experience": re.compile(r"^(?:(?:work|professional|industry)\s+)?experience|employment|internships?\s*:?$", re.I),
    "projects": re.compile(r"^(?:key\s+|academic\s+|personal\s+)?projects?\s*:?$", re.I),
    "skills": re.compile(r"^(?:technical\s+|core\s+|key\s+)?skills(?:\s*&\s*tools)?|competencies|technologies\s*:?$", re.I),
    "certifications": re.compile(r"^(?:certifications?|licenses?|awards?|achievements?)\s*:?$", re.I),
}

DEGREE_RE = re.compile(
    r"\b(b\.?tech|m\.?tech|b\.?e\.?|m\.?e\.?|b\.?sc|m\.?sc|bca|mca|mba|bba|b\.?com|m\.?com|"
    r"bachelor(?:'s)?(?:\s+of\s+[a-z\s]+)?|master(?:'s)?(?:\s+of\s+[a-z\s]+)?|ph\.?d|diploma)\b",
    re.I,
)

ACTION_VERBS = {
    "built", "designed", "developed", "implemented", "engineered", "architected",
    "optimized", "reduced", "increased", "improved", "launched", "led", "managed",
    "automated", "deployed", "created", "integrated", "analyzed", "delivered",
}

STOPWORDS = {
    "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "has", "in",
    "is", "it", "of", "on", "or", "that", "the", "to", "was", "were", "with", "you",
    "your", "our", "we", "will", "this", "using", "across", "into", "role", "join",
}


def extract_text_from_file(file_path: str) -> str:
    path = Path(file_path)
    suffix = path.suffix.lower()
    if suffix == ".pdf":
        reader = PdfReader(str(path))
        pages = [page.extract_text() or "" for page in reader.pages]
        return "\n".join(pages).strip()
    if suffix == ".docx":
        doc = Document(str(path))
        chunks = [p.text.strip() for p in doc.paragraphs if p.text.strip()]
        for table in doc.tables:
            for row in table.rows:
                row_text = " | ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
                if row_text:
                    chunks.append(row_text)
        return "\n".join(chunks).strip()
    if suffix == ".txt":
        return path.read_text(encoding="utf-8", errors="replace").strip()
    raise ValueError(f"Unsupported file extension: {suffix}")


def split_sections(lines: list[str]) -> dict[str, list[str]]:
    sections: dict[str, list[str]] = {"header": []}
    current = "header"
    for line in lines:
        cleaned = line.strip()
        if not cleaned:
            continue
        matched_section = None
        if len(cleaned) <= 45:
            for sec_name, pattern in SECTION_HEADERS.items():
                if pattern.match(cleaned):
                    matched_section = sec_name
                    break
        if matched_section:
            current = matched_section
            sections.setdefault(current, [])
        else:
            sections.setdefault(current, []).append(cleaned)
    return sections


def extract_skills(text: str) -> tuple[list[str], list[str]]:
    tech_found: list[str] = []
    seen_tech = set()
    for alias, canonical in TECH_SKILL_ALIASES.items():
        pattern = re.compile(rf"(?:^|[^a-z0-9.]){re.escape(alias)}(?:$|[^a-z0-9])", re.I)
        if pattern.search(text) and canonical not in seen_tech:
            seen_tech.add(canonical)
            tech_found.append(canonical)

    soft_found: list[str] = []
    seen_soft = set()
    for skill in SOFT_SKILLS:
        normalized = "problem solving" if skill == "problem-solving" else skill
        pattern = re.compile(rf"(?:^|[^a-z]){re.escape(skill)}(?:$|[^a-z])", re.I)
        if pattern.search(text) and normalized not in seen_soft:
            seen_soft.add(normalized)
            soft_found.append(normalized)

    return tech_found, soft_found


def extract_personal_info(text: str, header_lines: list[str]) -> dict[str, str]:
    email_match = re.search(r"[\w.+-]+@[\w-]+\.[\w.-]+", text)
    phone_match = re.search(r"(\+?\d[\d\s()-]{8,16}\d)", text)
    linkedin_match = re.search(r"(?:https?://)?(?:www\.)?linkedin\.com/in/[\w-]+/?", text, re.I)
    github_match = re.search(r"(?:https?://)?(?:www\.)?github\.com/[\w-]+/?", text, re.I)

    portfolio = ""
    for url_match in re.finditer(r"https?://[^\s,|]+", text, re.I):
        url = url_match.group(0).rstrip(".,)")
        if "linkedin.com" not in url.lower() and "github.com" not in url.lower():
            portfolio = url
            break

    skip_re = re.compile(r"^(resume|curriculum vitae|cv|profile|contact|summary|portfolio)$", re.I)
    name = ""
    for line in header_lines[:6]:
        candidate = line.split("|")[0].strip()
        if (
            candidate
            and not skip_re.match(candidate)
            and "@" not in candidate
            and "http" not in candidate.lower()
            and not re.search(r"\d{5,}", candidate)
            and 2 <= len(candidate.split()) <= 5
            and len(candidate) <= 60
        ):
            name = candidate
            break

    location = ""
    loc_match = re.search(
        r"\b(Bengaluru|Bangalore|Pune|Hyderabad|Mumbai|Delhi|Noida|Gurugram|Gurgaon|Chennai|Kolkata|Remote|San Francisco|New York|London)\b",
        "\n".join(header_lines[:8]),
        re.I,
    )
    if loc_match:
        location = loc_match.group(1)

    return {
        "name": name,
        "email": email_match.group(0) if email_match else "",
        "phone": phone_match.group(1).strip() if phone_match else "",
        "location": location,
        "linkedin": linkedin_match.group(0) if linkedin_match else "",
        "github": github_match.group(0) if github_match else "",
        "portfolio": portfolio,
    }


def extract_education(sections: dict[str, list[str]], all_lines: list[str]) -> list[dict[str, str]]:
    source_lines = sections.get("education") or [l for l in all_lines if DEGREE_RE.search(l)]
    education: list[dict[str, str]] = []
    current_entry: dict[str, str] | None = None

    for line in source_lines:
        deg_match = DEGREE_RE.search(line)
        year_match = re.search(r"\b(19\d{2}|20\d{2})\b", line)
        grade_match = re.search(r"(?:cgpa|gpa|percentage)\s*:?\s*([\d.]+(?:\s*/\s*[\d.]+|%)?)", line, re.I)

        if deg_match:
            if current_entry:
                education.append(current_entry)
            parts = [p.strip() for p in re.split(r"\s*[|\-–—,]\s*", line) if p.strip()]
            degree_text = parts[0] if parts else line[:120]
            institute_text = ""
            for p in parts[1:]:
                if not re.fullmatch(r"(?:19|20)\d{2}(?:\s*[-–]\s*(?:19|20)\d{2})?", p) and "cgpa" not in p.lower():
                    institute_text = p
                    break
            current_entry = {
                "degree": degree_text[:120],
                "institution": institute_text[:140],
                "year": year_match.group(1) if year_match else "",
                "grade": grade_match.group(1) if grade_match else "",
            }
        elif current_entry:
            if not current_entry["institution"] and len(line) <= 120:
                current_entry["institution"] = line
            if not current_entry["year"] and year_match:
                current_entry["year"] = year_match.group(1)
            if not current_entry["grade"] and grade_match:
                current_entry["grade"] = grade_match.group(1)

    if current_entry:
        education.append(current_entry)
    return education[:5]


def extract_experience(sections: dict[str, list[str]], full_text: str) -> tuple[list[dict], float]:
    exp_lines = sections.get("experience", [])
    experiences: list[dict] = []
    date_range_re = re.compile(
        r"((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{4}|\d{4})\s*[-–to]+\s*"
        r"((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{4}|\d{4}|present|current)",
        re.I,
    )

    current: dict | None = None
    for line in exp_lines:
        is_bullet = line.startswith(("-", "•", "*", "–"))
        clean = line.lstrip("-•*– ").strip()
        range_match = date_range_re.search(clean)

        if not is_bullet and (range_match or "|" in clean or " at " in clean.lower() or " — " in clean):
            if current:
                experiences.append(current)
            duration = range_match.group(0) if range_match else ""
            title_part = date_range_re.sub("", clean).strip(" |,-–—")
            title, company = title_part, ""
            if "|" in title_part:
                bits = [b.strip() for b in title_part.split("|", 1)]
                title, company = bits[0], bits[1]
            elif " at " in title_part.lower():
                idx = title_part.lower().find(" at ")
                title, company = title_part[:idx].strip(), title_part[idx + 4:].strip()
            elif " - " in title_part:
                bits = [b.strip() for b in title_part.split(" - ", 1)]
                title, company = bits[0], bits[1]

            current = {
                "title": title[:120],
                "company": company[:120],
                "duration": duration[:60],
                "highlights": [],
            }
        elif current and clean:
            if len(current["highlights"]) < 5:
                current["highlights"].append(clean[:240])
        elif not current and clean:
            current = {"title": clean[:120], "company": "", "duration": "", "highlights": []}

    if current:
        experiences.append(current)

    # Estimate total years transparently from explicit claim or work experience year spans
    explicit = re.search(r"(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)\s+(?:of\s+)?experience", full_text, re.I)
    if explicit:
        total_years = round(min(40.0, float(explicit.group(1))), 1)
    else:
        current_year = datetime.now().year
        span_years = 0.0
        for item in experiences:
            yrs = [int(y) for y in re.findall(r"\b(19\d{2}|20\d{2})\b", item.get("duration", ""))]
            has_present = bool(re.search(r"\b(present|current)\b", item.get("duration", ""), re.I))
            if yrs:
                start_y = min(yrs)
                end_y = current_year if has_present else max(yrs)
                if 0 <= end_y - start_y <= 30:
                    span_years += max(0.5, float(end_y - start_y))
        total_years = round(min(40.0, span_years), 1)

    return experiences[:8], total_years


def extract_projects(sections: dict[str, list[str]]) -> list[dict]:
    proj_lines = sections.get("projects", [])
    projects: list[dict] = []
    current: dict | None = None

    for line in proj_lines:
        is_bullet = line.startswith(("-", "•", "*", "–"))
        clean = line.lstrip("-•*– ").strip()
        if not is_bullet and len(clean) <= 100:
            if current:
                projects.append(current)
            name, stack_hint = clean, ""
            if "|" in clean:
                name, stack_hint = [p.strip() for p in clean.split("|", 1)]
            elif "(" in clean and clean.endswith(")"):
                idx = clean.find("(")
                name = clean[:idx].strip()
                stack_hint = clean[idx + 1:-1].strip()
            tech, _ = extract_skills(stack_hint or clean)
            current = {"name": name[:120], "techStack": tech, "description": ""}
        elif current:
            tech_more, _ = extract_skills(clean)
            for t in tech_more:
                if t not in current["techStack"]:
                    current["techStack"].append(t)
            if current["description"]:
                current["description"] = (current["description"] + " " + clean)[:320]
            else:
                current["description"] = clean[:320]
        else:
            tech, _ = extract_skills(clean)
            projects.append({"name": clean[:80], "techStack": tech, "description": clean[:320]})

    if current:
        projects.append(current)
    return projects[:6]


def score_resume(parsed: dict, raw_text: str, sections: dict[str, list[str]]) -> tuple[int, dict, list[str], list[str]]:
    personal = parsed["personalInfo"]
    contact_pts = 0
    if personal["name"]:
        contact_pts += 4
    if personal["email"]:
        contact_pts += 4
    if personal["phone"]:
        contact_pts += 3
    if personal["linkedin"] or personal["github"] or personal["portfolio"]:
        contact_pts += 4

    edu_pts = 0
    if parsed["education"]:
        edu_pts += 10
        if any(e.get("institution") or e.get("year") for e in parsed["education"]):
            edu_pts += 5

    tech_count = len(parsed["skills"]["technical"])
    soft_count = len(parsed["skills"]["soft"])
    skills_pts = min(18, tech_count * 2) + min(7, soft_count * 2)

    exp_pts = 0
    if parsed["experience"]:
        exp_pts += min(13, 7 + len(parsed["experience"]) * 3)
    if parsed["projects"]:
        exp_pts += min(7, 3 + len(parsed["projects"]) * 2)

    has_metrics = bool(re.search(r"\b\d+%|\b\d+x\b|\$\d+|\b\d+\s*(?:users|ms|requests|clients|students)\b", raw_text, re.I))
    has_action_verb = any(v in raw_text.lower().split() for v in ACTION_VERBS)
    if has_metrics:
        exp_pts += 3
    if has_action_verb:
        exp_pts += 2
    exp_pts = min(25, exp_pts)

    word_count = len(raw_text.split())
    structure_pts = 0
    if parsed["summary"]:
        structure_pts += 7
    if 150 <= word_count <= 950:
        structure_pts += 7
    elif word_count >= 70:
        structure_pts += 4
    named_sections = sum(1 for k in ("education", "experience", "projects", "skills") if sections.get(k))
    structure_pts += min(6, named_sections * 2)

    total_score = max(0, min(100, contact_pts + edu_pts + skills_pts + exp_pts + structure_pts))

    breakdown = {
        "contact": {"score": contact_pts, "max": 15},
        "education": {"score": edu_pts, "max": 15},
        "skills": {"score": skills_pts, "max": 25},
        "experienceAndProjects": {"score": exp_pts, "max": 25},
        "structure": {"score": structure_pts, "max": 20},
    }

    strengths = []
    suggestions = []
    if contact_pts >= 11:
        strengths.append("Complete contact information and developer/profile links.")
    else:
        if not personal["email"] or not personal["phone"]:
            suggestions.append("Add both a valid email address and phone number at the top of your resume.")
        if not (personal["linkedin"] or personal["github"]):
            suggestions.append("Include your GitHub or LinkedIn profile URL to boost recruiter trust.")

    if tech_count >= 6:
        strengths.append(f"Strong technical skill coverage ({tech_count} identified skills).")
    else:
        suggestions.append("List core programming languages, frameworks, and tools explicitly in a Skills section.")

    if soft_count >= 2:
        strengths.append("Includes relevant soft skills and collaboration competencies.")
    else:
        suggestions.append("Highlight 2–3 soft skills such as communication, teamwork, or problem solving.")

    if parsed["experience"] or parsed["projects"]:
        strengths.append("Includes practical experience or hands-on project evidence.")
    else:
        suggestions.append("Add internships, work experience, or 2–3 technical projects with tech stack details.")

    if not has_metrics:
        suggestions.append("Quantify impact with numbers (e.g., 'Reduced API latency by 35%' or 'Served 2,000+ users').")
    if not parsed["summary"]:
        suggestions.append("Add a concise 2–3 line professional summary tailored to your target roles.")

    return total_score, breakdown, strengths, suggestions


def parse_resume_text(raw_text: str) -> dict:
    lines = [l.strip() for l in raw_text.splitlines() if l.strip()]
    sections = split_sections(lines)
    personal = extract_personal_info(raw_text, sections.get("header", lines[:8]))
    tech_skills, soft_skills = extract_skills(raw_text)
    education = extract_education(sections, lines)
    experience, total_years = extract_experience(sections, raw_text)
    projects = extract_projects(sections)

    summary_lines = sections.get("summary", [])
    summary = " ".join(summary_lines)[:420] if summary_lines else ""

    parsed = {
        "personalInfo": personal,
        "summary": summary,
        "education": education,
        "skills": {
            "technical": tech_skills,
            "soft": soft_skills,
            "all": tech_skills + soft_skills,
        },
        "experience": experience,
        "projects": projects,
        "totalYearsExperience": total_years,
    }

    score, breakdown, strengths, suggestions = score_resume(parsed, raw_text, sections)
    parsed["resumeScore"] = score
    parsed["scoreBreakdown"] = breakdown
    parsed["strengths"] = strengths
    parsed["suggestions"] = suggestions
    return parsed


def tokenize(text: str) -> list[str]:
    tokens = re.findall(r"[a-z0-9+#.]{2,}", text.lower())
    return [t for t in tokens if t not in STOPWORDS]


def tfidf_cosine_scores(candidate_doc: str, job_docs: list[str]) -> list[float]:
    docs = [tokenize(candidate_doc)] + [tokenize(d) for d in job_docs]
    n_docs = len(docs)
    df: Counter[str] = Counter()
    for tokens in docs:
        for term in set(tokens):
            df[term] += 1

    def build_vec(tokens: list[str]) -> dict[str, float]:
        tf = Counter(tokens)
        total = max(1, len(tokens))
        vec = {}
        for term, count in tf.items():
            idf = math.log((1 + n_docs) / (1 + df[term])) + 1.0
            vec[term] = (count / total) * idf
        return vec

    cand_vec = build_vec(docs[0])
    cand_norm = math.sqrt(sum(v * v for v in cand_vec.values())) or 1.0

    scores = []
    for job_tokens in docs[1:]:
        j_vec = build_vec(job_tokens)
        j_norm = math.sqrt(sum(v * v for v in j_vec.values())) or 1.0
        dot = sum(cand_vec.get(t, 0.0) * val for t, val in j_vec.items())
        scores.append(dot / (cand_norm * j_norm))
    return scores


def match_jobs(profile: dict, jobs: list[dict]) -> list[dict]:
    if not jobs:
        return []

    cand_skills_raw = profile.get("skills", [])
    if isinstance(cand_skills_raw, dict):
        cand_skills = [s.lower() for s in cand_skills_raw.get("all", [])]
    else:
        cand_skills = [str(s).lower() for s in cand_skills_raw]
    cand_skill_set = set(cand_skills)
    cand_years = float(profile.get("totalYearsExperience", 0) or 0)

    edu_text = " ".join(
        f"{e.get('degree', '')} {e.get('institution', '')}" for e in profile.get("education", [])
    )
    exp_text = " ".join(
        f"{e.get('title', '')} {' '.join(e.get('highlights', []))}" for e in profile.get("experience", [])
    )
    proj_text = " ".join(
        f"{p.get('name', '')} {' '.join(p.get('techStack', []))} {p.get('description', '')}"
        for p in profile.get("projects", [])
    )
    cand_doc = f"{profile.get('summary', '')} {' '.join(cand_skills)} {edu_text} {exp_text} {proj_text}"

    job_docs = [
        f"{j.get('title', '')} {j.get('description', '')} {' '.join(j.get('skills', []))} {j.get('jobType', '')} {j.get('experienceLevel', '')}"
        for j in jobs
    ]
    sim_scores = tfidf_cosine_scores(cand_doc, job_docs)

    results = []
    for job, sim in zip(jobs, sim_scores):
        req_skills = [str(s).strip().lower() for s in job.get("skills", []) if str(s).strip()]
        matched = [s for s in req_skills if s in cand_skill_set]
        missing = [s for s in req_skills if s not in cand_skill_set]

        skill_ratio = (len(matched) / len(req_skills)) if req_skills else 0.0
        exp_level = str(job.get("experienceLevel", "")).lower()
        job_type = str(job.get("jobType", "")).lower()
        is_entry_or_intern = exp_level in ("internship", "entry-level") or job_type == "internship"

        if is_entry_or_intern:
            exp_fit = 1.0 if cand_years <= 2.5 else 0.75
        elif exp_level == "mid-level":
            exp_fit = 1.0 if 1.5 <= cand_years <= 6 else (0.65 if cand_years < 1.5 else 0.85)
        else:
            exp_fit = 1.0 if cand_years >= 3.0 else 0.45

        weighted = (0.65 * skill_ratio) + (0.20 * min(1.0, sim * 2.2)) + (0.15 * exp_fit)
        match_percent = max(0, min(100, round(weighted * 100)))

        reasons = []
        if matched:
            reasons.append(f"Matches {len(matched)} of {len(req_skills)} required skills ({', '.join(matched[:4])}).")
        else:
            reasons.append("Partial domain overlap; upskilling on core requirements recommended.")

        if sim >= 0.12:
            reasons.append("Strong NLP profile alignment with role responsibilities.")
        if is_entry_or_intern and cand_years <= 2:
            reasons.append("Ideal fit for students and early-career candidates.")
        elif exp_fit >= 0.9:
            reasons.append("Experience level aligns well with role expectations.")

        results.append({
            "jobId": str(job.get("id") or job.get("_id") or ""),
            "matchPercent": match_percent,
            "matchedSkills": matched,
            "missingSkills": missing,
            "semanticSimilarity": round(sim, 3),
            "isEntryOrInternship": is_entry_or_intern,
            "reasons": reasons,
        })

    results.sort(key=lambda r: (r["matchPercent"], len(r["matchedSkills"])), reverse=True)
    return results


def main():
    parser = argparse.ArgumentParser(description="AI Resume Parser & Job Matcher")
    parser.add_argument("--mode", choices=["parse", "match"], required=True)
    parser.add_argument("--file", help="Path to resume file for --mode parse")
    args = parser.parse_args()

    payload = {}
    if not sys.stdin.isatty():
        raw_stdin = sys.stdin.read().strip()
        if raw_stdin:
            payload = json.loads(raw_stdin)

    if args.mode == "parse":
        raw_text = extract_text_from_file(args.file) if args.file else payload.get("text", "")
        if len(raw_text.strip()) < 25:
            print(json.dumps({"error": "Resume text is too short or unreadable."}))
            sys.exit(2)
        parsed = parse_resume_text(raw_text)
        jobs = payload.get("jobs", [])
        matches = match_jobs(parsed, jobs) if jobs else []
        print(json.dumps({"rawText": raw_text[:20000], "parsed": parsed, "matches": matches}))
    elif args.mode == "match":
        profile = payload.get("profile", {})
        jobs = payload.get("jobs", [])
        print(json.dumps({"matches": match_jobs(profile, jobs)}))


if __name__ == "__main__":
    main()
