const { spawn } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const crypto = require("node:crypto");

const ROOT_DIR = path.resolve(__dirname, "..", "..");
const VENV_PYTHON_WIN = path.join(ROOT_DIR, ".venv", "Scripts", "python.exe");
const VENV_PYTHON_POSIX = path.join(ROOT_DIR, ".venv", "bin", "python");
const SCRIPT_PATH = path.join(ROOT_DIR, "ai", "resume_analyzer.py");

function resolvePythonExecutable() {
  if (process.env.PYTHON_PATH && fs.existsSync(process.env.PYTHON_PATH)) {
    return process.env.PYTHON_PATH;
  }
  if (fs.existsSync(VENV_PYTHON_WIN)) {
    return VENV_PYTHON_WIN;
  }
  if (fs.existsSync(VENV_PYTHON_POSIX)) {
    return VENV_PYTHON_POSIX;
  }
  const winFallback = "C:\\Users\\dell\\AppData\\Local\\Python\\pythoncore-3.14-64\\python.exe";
  if (fs.existsSync(winFallback)) {
    return winFallback;
  }
  return process.platform === "win32" ? "python" : "python3";
}

function runPython(args, inputPayload = null) {
  return new Promise((resolve, reject) => {
    const py = spawn(resolvePythonExecutable(), [SCRIPT_PATH, ...args], {
      cwd: ROOT_DIR,
      windowsHide: true,
    });

    let stdout = "";
    let stderr = "";
    py.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });
    py.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    py.on("error", (err) => reject(err));
    py.on("close", (code) => {
      let parsed = null;
      try {
        parsed = stdout ? JSON.parse(stdout) : null;
      } catch {
        parsed = null;
      }
      if (code !== 0) {
        const msg = parsed?.error || stderr.trim() || `Python AI engine exited with code ${code}`;
        const error = new Error(msg);
        error.statusCode = code === 2 ? 422 : 500;
        return reject(error);
      }
      resolve(parsed);
    });

    if (inputPayload !== null) {
      py.stdin.write(JSON.stringify(inputPayload));
    }
    py.stdin.end();
  });
}

async function analyzeResumeBuffer({ buffer, originalname, jobs = [] }) {
  const ext = path.extname(originalname || "").toLowerCase();
  if (![".pdf", ".docx", ".txt"].includes(ext)) {
    const err = new Error("Only PDF, DOCX, or TXT files are supported.");
    err.statusCode = 400;
    throw err;
  }

  const tempPath = path.join(os.tmpdir(), `vjf-resume-${crypto.randomUUID()}${ext}`);
  await fs.promises.writeFile(tempPath, buffer);
  try {
    return await runPython(["--mode", "parse", "--file", tempPath], { jobs });
  } finally {
    await fs.promises.unlink(tempPath).catch(() => {});
  }
}

async function matchProfileWithJobs(profile, jobs = []) {
  return runPython(["--mode", "match"], { profile, jobs });
}

module.exports = {
  analyzeResumeBuffer,
  matchProfileWithJobs,
  resolvePythonExecutable,
};
