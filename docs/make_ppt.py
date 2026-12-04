from pathlib import Path
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN
from pptx.enum.shapes import MSO_SHAPE

DOCS_DIR = Path(__file__).resolve().parent
ASSETS_DIR = DOCS_DIR / "assets"

BLUE = RGBColor(0x00, 0x66, 0xB2)
DARK = RGBColor(0x0F, 0x17, 0x2A)
TEAL = RGBColor(0x0F, 0x76, 0x6E)
GOLD = RGBColor(0xF5, 0xB8, 0x00)
MUTED = RGBColor(0x47, 0x55, 0x69)
LIGHT_BG = RGBColor(0xF4, 0xF7, 0xFB)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
BORDER = RGBColor(0xCB, 0xD5, 0xE1)


def add_header(slide, slide_num, title_text):
    # Top accent bar
    bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(13.33), Inches(0.12))
    bar.fill.solid()
    bar.fill.fore_color.rgb = BLUE
    bar.line.fill.background()

    # Slide title
    tb = slide.shapes.add_textbox(Inches(0.65), Inches(0.32), Inches(11.0), Inches(0.7))
    tf = tb.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = title_text
    p.font.name = "Calibri"
    p.font.size = Pt(28)
    p.font.bold = True
    p.font.color.rgb = DARK

    # Divider line
    line = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.65), Inches(1.02), Inches(12.0), Inches(0.03))
    line.fill.solid()
    line.fill.fore_color.rgb = GOLD
    line.line.fill.background()

    # Slide number pill
    num_box = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(12.25), Inches(0.35), Inches(0.5), Inches(0.5))
    num_box.fill.solid()
    num_box.fill.fore_color.rgb = BLUE
    num_box.line.fill.background()
    np_tf = num_box.text_frame
    np_p = np_tf.paragraphs[0]
    np_p.text = str(slide_num)
    np_p.alignment = PP_ALIGN.CENTER
    np_p.font.size = Pt(14)
    np_p.font.bold = True
    np_p.font.color.rgb = WHITE

    # Footer
    ft = slide.shapes.add_textbox(Inches(0.65), Inches(7.08), Inches(12.0), Inches(0.3))
    fp = ft.text_frame.paragraphs[0]
    fp.text = "Gulzar Group of Institutions  |  BCA Semester 5  |  Virtual Job Fair Platform with AI Resume Parser"
    fp.font.size = Pt(10)
    fp.font.color.rgb = MUTED


def add_numbered_cards(slide, items, left=0.65, top=1.25, width=12.0, gap=0.18, card_h=1.22):
    for idx, (num, heading, body) in enumerate(items):
        y = top + idx * (card_h + gap)
        card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(left), Inches(y), Inches(width), Inches(card_h))
        card.fill.solid()
        card.fill.fore_color.rgb = LIGHT_BG
        card.line.color.rgb = BORDER

        badge = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(left + 0.18), Inches(y + 0.24), Inches(0.55), Inches(0.55))
        badge.fill.solid()
        badge.fill.fore_color.rgb = BLUE
        badge.line.fill.background()
        bp = badge.text_frame.paragraphs[0]
        bp.text = str(num)
        bp.alignment = PP_ALIGN.CENTER
        bp.font.size = Pt(16)
        bp.font.bold = True
        bp.font.color.rgb = WHITE

        tb = slide.shapes.add_textbox(Inches(left + 0.9), Inches(y + 0.12), Inches(width - 1.1), Inches(card_h - 0.2))
        tf = tb.text_frame
        tf.word_wrap = True
        p1 = tf.paragraphs[0]
        p1.text = heading
        p1.font.size = Pt(16)
        p1.font.bold = True
        p1.font.color.rgb = DARK

        p2 = tf.add_paragraph()
        p2.text = body
        p2.font.size = Pt(13.5)
        p2.font.color.rgb = MUTED


def add_table(slide, rows, col_widths, left=0.65, top=1.35, height=4.4):
    table_shape = slide.shapes.add_table(len(rows), len(rows[0]), Inches(left), Inches(top), Inches(sum(col_widths)), Inches(height))
    table = table_shape.table
    for c_idx, w in enumerate(col_widths):
        table.columns[c_idx].width = Inches(w)

    for r_idx, row in enumerate(rows):
        for c_idx, val in enumerate(row):
            cell = table.cell(r_idx, c_idx)
            cell.fill.solid()
            if r_idx == 0:
                cell.fill.fore_color.rgb = BLUE
            elif r_idx % 2 == 1:
                cell.fill.fore_color.rgb = WHITE
            else:
                cell.fill.fore_color.rgb = LIGHT_BG

            p = cell.text_frame.paragraphs[0]
            p.text = str(val)
            p.font.size = Pt(13 if r_idx > 0 else 14)
            p.font.bold = r_idx == 0
            p.font.color.rgb = WHITE if r_idx == 0 else DARK


def build_presentation():
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank = prs.slide_layouts[6]

    # SLIDE 1: Cover Slide (GGI Final Presentation Format)
    s1 = prs.slides.add_slide(blank)
    band = s1.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(13.333), Inches(0.22))
    band.fill.solid()
    band.fill.fore_color.rgb = BLUE
    band.line.fill.background()

    badge_img = ASSETS_DIR / "ggi_badge.png"
    if badge_img.exists():
        s1.shapes.add_picture(str(badge_img), Inches(0.7), Inches(0.45), width=Inches(3.2))

    tb = s1.shapes.add_textbox(Inches(0.7), Inches(2.25), Inches(11.9), Inches(2.0))
    tf = tb.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = "VIRTUAL JOB FAIR PLATFORM WITH AI RESUME PARSER"
    p.font.size = Pt(34)
    p.font.bold = True
    p.font.color.rgb = BLUE

    p2 = tf.add_paragraph()
    p2.text = "Final Presentation  |  Major Project  |  Department of Computer Applications"
    p2.font.size = Pt(17)
    p2.font.bold = True
    p2.font.color.rgb = DARK

    p3 = tf.add_paragraph()
    p3.text = "BCA  |  Semester 5  |  Date: [DD/MM/YYYY]  |  Group No.: [XX]"
    p3.font.size = Pt(14)
    p3.font.color.rgb = MUTED

    # Guide & Submitted By cards
    guide_box = s1.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.7), Inches(4.65), Inches(5.3), Inches(2.2))
    guide_box.fill.solid()
    guide_box.fill.fore_color.rgb = LIGHT_BG
    guide_box.line.color.rgb = BLUE
    gt = guide_box.text_frame
    gt.word_wrap = True
    gp = gt.paragraphs[0]
    gp.text = "PROJECT GUIDE"
    gp.font.size = Pt(13)
    gp.font.bold = True
    gp.font.color.rgb = BLUE
    gp2 = gt.add_paragraph()
    gp2.text = "\n[Project Guide Name]\n[Designation, Dept. of Computer Applications]\nGulzar Group of Institutes, Khanna"
    gp2.font.size = Pt(14)
    gp2.font.color.rgb = DARK

    sub_box = s1.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(6.35), Inches(4.65), Inches(6.25), Inches(2.2))
    sub_box.fill.solid()
    sub_box.fill.fore_color.rgb = LIGHT_BG
    sub_box.line.color.rgb = TEAL
    st = sub_box.text_frame
    st.word_wrap = True
    sp = st.paragraphs[0]
    sp.text = "SUBMITTED BY"
    sp.font.size = Pt(13)
    sp.font.bold = True
    sp.font.color.rgb = TEAL
    sp2 = st.add_paragraph()
    sp2.text = "[Student Name 1] ([Roll No.])\n[Student Name 2] ([Roll No.])\n[Student Name 3] ([Roll No.])\n[Student Name 4] ([Roll No.])  |  [Student Name 5] ([Roll No.])"
    sp2.font.size = Pt(13.5)
    sp2.font.color.rgb = DARK

    # SLIDE 2: Presentation Outline (1)
    s2 = prs.slides.add_slide(blank)
    add_header(s2, 1, "Presentation Outline")
    outline_items = [
        ("1", "Introduction, Problem Statement & Objectives", "Context, recruitment gaps, motivation, scope, and measurable project objectives."),
        ("2", "Literature Review & Research Gap", "Review of existing job portals and ATS parsers, and the research gap addressed."),
        ("3", "Methodology, Architecture & Tools", "System architecture diagram, workflow stages, and full-stack AI technology stack."),
        ("4", "Mid-Term Suggestions & Incorporation", "Evaluator feedback implemented along with added AI TF-IDF matching innovation."),
        ("5", "Implementation & Live Demonstration", "Core backend/Python AI/frontend modules and live end-to-end walkthrough."),
        ("6", "Results, Conclusion & Future Scope", "Automated test metrics, comparison chart, outcomes, future extensions, and references."),
    ]
    add_numbered_cards(s2, outline_items, card_h=0.76, gap=0.14)

    # SLIDE 3: Introduction & Problem Statement (2)
    s3 = prs.slides.add_slide(blank)
    add_header(s3, 2, "Introduction & Problem Statement")
    add_numbered_cards(s3, [
        ("1", "Background", "Campus placements and virtual career fairs bridge students and employers, yet traditional hiring relies on manual PDF/DOCX screening and disconnected tools for resume review, job search, and online interviews."),
        ("2", "Problem Statement", "Students lack transparent feedback on why their resumes are rejected or which skills are missing, while recruiters spend excessive hours filtering unstructured resumes across hundreds of applicants."),
        ("3", "Motivation", "Automating resume parsing with Python NLP and combining it with live virtual booths creates a fair, transparent, and data-driven recruitment ecosystem for students, companies, and placement cells."),
        ("4", "Scope", "Covers 3 role dashboards (Student, Company, Admin), Python PDF/DOCX AI parsing, TF-IDF job matching, job portal filters, virtual fair booths, and interview scheduling; excludes third-party payroll/background checks."),
    ], card_h=1.22, gap=0.16)

    # SLIDE 4: Objectives of the Project (3)
    s4 = prs.slides.add_slide(blank)
    add_header(s4, 3, "Objectives of the Project")
    add_numbered_cards(s4, [
        ("1", "Objective 1: Build an Accurate Python AI Resume Parser", "Extract personal details, education, technical/soft skills, experience, and projects from PDF/DOCX resumes without inventing missing data, and score resumes out of 100."),
        ("2", "Objective 2: Implement Explainable AI Job Matching", "Use TF-IDF cosine similarity and skill-overlap scoring to compute match percentages, explain suitability reasons, and highlight missing skills for roles and internships."),
        ("3", "Objective 3: Develop a Virtual Job Fair & Interview Module", "Enable upcoming fair listings, student/company registration, virtual company booths, event schedules, participant tracking, and online interview booking with meeting links."),
        ("4", "Objective 4: Deliver Role-Based Dashboards & Analytics", "Provide secure JWT-authenticated dashboards for Students, Companies, and Admins backed by MongoDB and interactive Chart.js recruitment visualizations."),
    ], card_h=1.22, gap=0.16)

    # SLIDE 5: Literature Review & Research Gap (4)
    s5 = prs.slides.add_slide(blank)
    add_header(s5, 4, "Literature Review & Research Gap")
    add_table(s5, [
        ["Author / Year", "Technique / Work", "Limitation / Gap"],
        ["Kumar & Sharma (2022)", "Keyword-based ATS resume parser using static regex rules", "No transparent 100-point scoring breakdown or actionable suggestions for students."],
        ["Patel et al. (2023)", "TF-IDF & Cosine Similarity job recommender for portals", "Lacks virtual career fair booths, interview booking, and recruiter analytics."],
        ["Chen & Wang (2024)", "LLM-based resume summarization & candidate ranking", "High API cost and risk of hallucinating missing credentials; no local fallback."],
    ], [2.5, 4.7, 4.8], top=1.35, height=3.8)
    gap_box = s5.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.65), Inches(5.45), Inches(12.0), Inches(1.2))
    gap_box.fill.solid()
    gap_box.fill.fore_color.rgb = RGBColor(0xE0, 0xF2, 0xFE)
    gap_box.line.color.rgb = BLUE
    gp = gap_box.text_frame.paragraphs[0]
    gp.text = "Research Gap Addressed: Existing systems separate ATS parsing, job recommendations, and virtual fairs, and often hallucinate fields. HireSphere AI unifies non-hallucinating Python NLP parsing, explainable TF-IDF matching, and live virtual fair booths in one secure platform."
    gp.font.size = Pt(14)
    gp.font.bold = True
    gp.font.color.rgb = DARK

    # SLIDE 6: Methodology & System Architecture (5)
    s6 = prs.slides.add_slide(blank)
    add_header(s6, 5, "Methodology & System Architecture")
    arch_img = ASSETS_DIR / "architecture_diagram.png"
    if arch_img.exists():
        s6.shapes.add_picture(str(arch_img), Inches(0.65), Inches(1.22), width=Inches(7.7))
    add_numbered_cards(s6, [
        ("1", "Requirement Gathering", "Mapped student, recruiter, and admin workflows & 12 MongoDB schemas."),
        ("2", "System Design", "Designed REST APIs, JWT RBAC, and Python NLP scoring rules."),
        ("3", "Implementation", "Built Express backend, Python analyzer, and responsive Chart.js UI."),
        ("4", "Testing & Evaluation", "Verified with automated E2E tests (4/4 passing) and real resume parsing."),
    ], left=8.55, top=1.22, width=4.1, card_h=1.25, gap=0.14)

    # SLIDE 7: Tools & Technologies Used (6)
    s7 = prs.slides.add_slide(blank)
    add_header(s7, 6, "Tools & Technologies Used")
    add_table(s7, [
        ["Category", "Tools, Languages & Libraries"],
        ["Hardware", "Standard x64 Laptop/Server (8+ GB RAM, Dual-Core+ CPU, SSD Storage)"],
        ["Software & Platform", "Node.js v24, Python 3.14 (.venv), MongoDB (Mongoose / MongoMemoryServer), Git & GitHub Actions CI (.yml)"],
        ["Languages", "JavaScript (ES2023+ Frontend & Node.js Backend), Python 3.14, HTML5, CSS3"],
        ["Libraries & APIs", "Express.js, Mongoose, JWT (jsonwebtoken), bcryptjs, Multer, pypdf, python-docx, Chart.js 4.4"],
    ], [3.0, 9.0], top=1.45, height=4.6)

    # SLIDE 8: Mid-Term Suggestions & Incorporation (7)
    s8 = prs.slides.add_slide(blank)
    add_header(s8, 7, "Mid-Term Suggestions & Incorporation")
    add_table(s8, [
        ["#", "Mid-term Suggestion", "Action Taken / Justification", "Status"],
        ["1", "Avoid inventing missing resume fields", "Enforced strict extraction-only rules in Python NLP parser; missing fields stay blank.", "Done"],
        ["2", "Add transparent resume scoring & tips", "Implemented 5-criteria 100-point rubric + Chart.js breakdown & improvement tips.", "Done"],
        ["3", "Support full job filtering & fair interviews", "Added 7 job filters, virtual fair booths, schedules, and Jitsi meeting link booking.", "Done"],
        ["+", "New Innovation Added", "Hybrid Python TF-IDF cosine similarity + skill-gap explainer + Admin moderation & CI/CD.", "Added"],
    ], [0.6, 3.6, 6.4, 1.4], top=1.35, height=4.5)

    # SLIDE 9: Implementation: Key Modules (8)
    s9 = prs.slides.add_slide(blank)
    add_header(s9, 8, "Implementation: Key Modules")
    add_numbered_cards(s9, [
        ("1", "Python AI/NLP Resume Parser & Job Matcher (ai/resume_analyzer.py)", "Parses PDF/DOCX via pypdf & python-docx, canonicalizes 95+ tech & 21 soft skills, scores 0–100, and computes TF-IDF + skill match explanations."),
        ("2", "Node.js, Express & MongoDB Backend (src/routes/, src/models/)", "12 Mongoose collections with JWT + bcryptjs authentication, strict Student/Company/Admin RBAC, Multer file validation, and rate limiting."),
        ("3", "Three Role Dashboards & Virtual Fair Hub (public/js/)", "Responsive SPA with Chart.js analytics, drag-and-drop resume scanner, candidate skill search, company verification, and virtual booth interview booking."),
        ("4", "Key Challenges Solved", "Solved cross-platform Python venv resolution, embedded MongoDB startup without external server setup, and non-hallucinating skill extraction."),
    ], card_h=1.22, gap=0.16)

    # SLIDE 10: Project Demonstration (9)
    s10 = prs.slides.add_slide(blank)
    add_header(s10, 9, "Project Demonstration & Objectives Achieved")
    score_img = ASSETS_DIR / "resume_score_breakdown.png"
    if score_img.exists():
        s10.shapes.add_picture(str(score_img), Inches(0.65), Inches(1.35), width=Inches(6.6))
    add_numbered_cards(s10, [
        ("✓", "Objective 1 Achieved", "PDF/DOCX/TXT parsed accurately into structured profile & 0–100 score."),
        ("✓", "Objective 2 Achieved", "AI match %, suitability reasons & missing skills displayed per job."),
        ("✓", "Objective 3 Achieved", "Virtual job fairs, company booths, schedules & interview links live."),
        ("✓", "Objective 4 Achieved", "Student, Recruiter & Admin dashboards connected to MongoDB + Chart.js."),
    ], left=7.55, top=1.35, width=5.1, card_h=1.18, gap=0.14)

    # SLIDE 11: Results & Discussion (10)
    s11 = prs.slides.add_slide(blank)
    add_header(s11, 10, "Results & Discussion")
    add_table(s11, [
        ["Metric / Test", "Traditional System", "HireSphere AI (Our Project)"],
        ["Resume Screening Time", "Minutes per candidate (manual)", "< 1.5 sec automated Python NLP parse"],
        ["Match Transparency", "Opaque / no skill gap feedback", "0–100 score + matched/missing skills + reasons"],
        ["E2E Automated Test Suite", "N/A", "4 / 4 integration suites passing (node --test)"],
    ], [2.4, 2.2, 2.3], left=0.65, top=1.3, height=3.1)

    res_img = ASSETS_DIR / "results_chart.png"
    if res_img.exists():
        s11.shapes.add_picture(str(res_img), Inches(7.75), Inches(1.25), width=Inches(4.95))

    obs_box = s11.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.65), Inches(4.7), Inches(12.0), Inches(1.95))
    obs_box.fill.solid()
    obs_box.fill.fore_color.rgb = LIGHT_BG
    obs_box.line.color.rgb = TEAL
    otf = obs_box.text_frame
    otf.word_wrap = True
    op1 = otf.paragraphs[0]
    op1.text = "Key Observation: Combining deterministic regex/alias skill extraction with Python TF-IDF cosine similarity eliminates hallucinated credentials while accurately ranking internships and full-time roles."
    op1.font.size = Pt(14)
    op1.font.bold = True
    op1.font.color.rgb = DARK
    op2 = otf.add_paragraph()
    op2.text = "\nDiscussion: Automated API tests verified RBAC isolation (401/403), duplicate application prevention (409), resume parsing accuracy (missing phone kept empty), and recruiter-to-admin workflows."
    op2.font.size = Pt(13.5)
    op2.font.color.rgb = MUTED

    # SLIDE 12: Conclusion (11)
    s12 = prs.slides.add_slide(blank)
    add_header(s12, 11, "Conclusion")
    add_numbered_cards(s12, [
        ("1", "Summary of System Built", "Successfully engineered HireSphere AI — a full-stack Virtual Job Fair Platform with Python AI Resume Parser, MongoDB persistence, Express JWT APIs, and Chart.js dashboards."),
        ("2", "All Defined Objectives Met", "Delivered non-hallucinating PDF/DOCX parsing, transparent 5-criteria scoring, explainable TF-IDF job matching, virtual fair booths with interview booking, and Admin moderation."),
        ("3", "Practical Impact & Learning", "Empowers students to close skill gaps before applying, accelerates recruiter shortlisting, and provides hands-on experience in full-stack AI integration and CI/CD."),
    ], card_h=1.55, gap=0.22)

    # SLIDE 13: Future Scope (12)
    s13 = prs.slides.add_slide(blank)
    add_header(s13, 12, "Future Scope")
    add_numbered_cards(s13, [
        ("1", "Transformer & Semantic Embeddings", "Upgrade TF-IDF matching with sentence-transformer embeddings (e.g., MiniLM) for deeper conceptual skill equivalence across domains."),
        ("2", "Built-In WebRTC Video & Live Chat Rooms", "Replace external meeting links with embedded WebRTC video/audio booths, real-time recruiter Q&A, and automated interview transcripts."),
        ("3", "University ERP Integration & Cloud Deployment", "Add college SSO authentication, bulk campus placement CSV/Excel exports, and containerized deployment on Docker / MongoDB Atlas."),
    ], card_h=1.55, gap=0.22)

    # SLIDE 14: References (13)
    s14 = prs.slides.add_slide(blank)
    add_header(s14, 13, "References")
    refs = [
        ("1", "[1] G. Salton and C. Buckley", "\"Term-weighting approaches in automatic text retrieval,\" Information Processing & Management, vol. 24, no. 5, pp. 513–523, 1988."),
        ("2", "[2] S. Kumar and R. Sharma", "\"Automated Resume Parsing and Skill Extraction using Natural Language Processing,\" Int. Journal of Computer Applications, 2022."),
        ("3", "[3] Express.js, Mongoose & Python pypdf/python-docx Documentation", "https://expressjs.com, https://mongoosejs.com, https://pypdf.readthedocs.io — Accessed Dec 2026."),
        ("4", "[4] Chart.js & MDN Web Accessibility / Dialog APIs", "https://www.chartjs.org/docs/latest/, https://developer.mozilla.org — Accessed Dec 2026."),
    ]
    add_numbered_cards(s14, refs, card_h=1.18, gap=0.16)

    # SLIDE 15: Thank You (14)
    s15 = prs.slides.add_slide(blank)
    band2 = s15.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(13.333), Inches(0.22))
    band2.fill.solid()
    band2.fill.fore_color.rgb = BLUE
    band2.line.fill.background()

    if badge_img.exists():
        s15.shapes.add_picture(str(badge_img), Inches(4.95), Inches(0.95), width=Inches(3.4))

    ty = s15.shapes.add_textbox(Inches(1.0), Inches(3.35), Inches(11.3), Inches(2.4))
    ty_tf = ty.text_frame
    p = ty_tf.paragraphs[0]
    p.text = "Thank You"
    p.alignment = PP_ALIGN.CENTER
    p.font.size = Pt(48)
    p.font.bold = True
    p.font.color.rgb = BLUE

    p2 = ty_tf.add_paragraph()
    p2.text = "Questions & Discussion"
    p2.alignment = PP_ALIGN.CENTER
    p2.font.size = Pt(24)
    p2.font.color.rgb = DARK

    p3 = ty_tf.add_paragraph()
    p3.text = "\n[Student Names]  |  [Supervisor Name]"
    p3.alignment = PP_ALIGN.CENTER
    p3.font.size = Pt(15)
    p3.font.color.rgb = MUTED

    out_path = DOCS_DIR / "Virtual_Job_Fair_AI_Presentation.pptx"
    prs.save(out_path)
    print("Saved PPTX:", out_path)


if __name__ == "__main__":
    build_presentation()
