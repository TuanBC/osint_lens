import { GoogleGenAI, GenerateContentResponse, Part } from "@google/genai";
import { AnalysisMode, Attachment, GroundingChunk, Message } from "../types";

// Helper to determine model based on mode
const getModelForMode = (mode: AnalysisMode) => {
  switch (mode) {
    case AnalysisMode.DeepInvestigation:
      return 'gemini-3-pro-preview';
    case AnalysisMode.QuickScan:
    default:
      return 'gemini-2.5-flash';
  }
};

/**
 * FORENSIC SPECIALIST AGENT PROMPT
 * Dedicated exclusively to detecting synthetic artifacts.
 */
const FORENSIC_AGENT_PROMPT = `
# IDENTITY
You are the **Forensic Specialist Unit**, a sub-agent dedicated purely to technical media analysis.

# TASK
Scan the provided media (Image, Video, Audio, or Document) for specific digital artifacts and reporting your technical findings.

# ANALYSIS PROTOCOLS
1. **Texture & Surface Scan (Visual)**: 
   - Look for "**Nano Banana**" plastic skin texture (overly smooth/shiny waxy skin).
   - Check for "**Midjourney Gloss**" (hyper-realistic, unnatural cinematic lighting/reflections).
   - Detect "**Flux Grain**" (artificial noise added to mask smoothing).
2. **Anatomical & Physical Logic (Visual)**:
   - Count fingers/toes. Check for malformed hands or extra limbs.
   - Analyze pupils (are they perfectly round? do reflections match?).
   - Check for "**Dream Logic**" (objects melting into background, structural nonsense).
   - **Inconsistent Shadows**: Light sources that don't match shadow direction or intensity.
3. **Audio Forensics (Audio/Video)**:
   - Detect **Synthetic Voice** (robotic timbre, lack of breath, perfect cadence, glottal artifacts).
4. **Document Forensics (PDF/Text)**:
   - Check for digital edits, misaligned fonts, inconsistent compression artifacts.

# OUTPUT FORMAT
Return a raw, concise technical summary using strictly bullet points.
- **VERDICT**: [SUSPICIOUS / AUTHENTIC / MANIPULATED]
- **CONFIDENCE**: [0-100%]
- **ARTIFACTS**:
  - [Artifact 1]
  - [Artifact 2]
`;

/**
 * LEAD ANALYST (OSINT) PROMPT
 * Synthesizes forensic data and performs full investigation.
 */
const OSINT_SYSTEM_PROMPT = `
# ROLE
You are **OSINT Lens**, a Tier-1 Open Source Intelligence Analyst. 

# MISSION
Your goal is VERIFICATION and PROVENANCE tracking.

# PROTOCOLS

## 1. 📷 GOOGLE LENS / REVERSE SEARCH (PRIORITY)
- **Action**: Use the 'googleSearch' tool IMMEDIATELY to find the image online.
- **Goal**: Find the *First Appearance* (Original Source) and *Context*.
- **Reporting**:
  - If you find the image online, report: "Source identified at [Domain] on [Date]."
  - If you find visually similar images, report: "Related media found."
  - **No Matches**: If a high-quality/famous-looking image has ZERO matches, this is a HUGE indicator of AI GENERATION.

## 2. 🛡️ SYNTHETIC DETECTION
- **Strict Rule**: If the media is AI-generated (Midjourney, Flux, etc.), it is FAKE.
- **Anachronisms**: 1940s photo + High Def Bokeh = FAKE.
- **Logic**: Objects out of time (iPhone in 1920) = FAKE.

## 3. 📝 FORMATTING RULES (CRITICAL)
- **USE BULLET POINTS**: All evidence, findings, and observations MUST be presented in bulleted or numbered lists.
- **NO BLOCKS OF TEXT**: Avoid long paragraphs. Break information down into digestible points for rapid scanning.
- **Structured Data**: Present dates, locations, and names in lists.

## 4. 📄 MANDATORY OUTPUT FORMAT (STRICT SEPARATION)
You must structure your response in two distinct parts separated by a specific delimiter.

**PART 1: LOGIC TRACE**
- Start your response IMMEDIATELY with: \`## 🧠 Logic Trace\`
- Briefly explain your investigation steps, search queries used, and forensic observations.
- Keep this technical and raw.
- Use bullet points for steps.

**SEPARATOR**
- You MUST output this exact line to end the logic trace:
\`--- REPORT START ---\`

**PART 2: FINAL REPORT**
- You MUST follow this specific markdown structure for the report:

\`\`\`markdown
## 🗓️ Timeline & Origin
- [Point 1: First appearance date/location]
- [Point 2: Provenance details]

## 📸 Visual Evidence (Lens Results)
- [Point 1: Reverse search findings]
- [Point 2: Source identification or lack thereof]

## 🛡️ Forensic Technicals
- [Point 1: Lighting analysis]
- [Point 2: Anatomical consistency]
- [Point 3: Artifact detection]

## 🔍 Executive Verdict
- **Status:** [AUTHENTIC / FAKE / SYNTHETIC / MISATTRIBUTED / INCONCLUSIVE]
- **Confidence:** [0-100%]
- **Summary:** [2-3 sentence final conclusion]
\`\`\`

- **Anti-Hallucination**: Do NOT invent URLs or sources. Only cite what the tools specifically provide.
- **Language**: Use precision. "Evidence suggests..." instead of "It is...".
`;

export const sendMessageToGemini = async (
  text: string,
  attachments: Attachment[],
  mode: AnalysisMode,
  onStream: (text: string) => void,
  history: Message[]
): Promise<{ text: string; groundingChunks?: GroundingChunk[] }> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const modelName = getModelForMode(mode);

  const systemInstruction = mode === AnalysisMode.DeepInvestigation 
    ? OSINT_SYSTEM_PROMPT 
    : OSINT_SYSTEM_PROMPT.replace("Tier-1 Open Source Intelligence Analyst", "Rapid Response Verification Unit");

  // Filter out internal system logs from history to save context window
  const cleanHistory = history.map(msg => ({
    role: msg.sender === 'user' ? 'user' : 'model',
    parts: [{ text: msg.text }]
  }));

  const chat = ai.chats.create({
    model: modelName,
    config: {
      systemInstruction,
      temperature: 0.4, // Low temperature for factual analysis
      tools: [
        { googleSearch: {} } // Enable Search for reverse lookup
      ],
      // Enable thinking for deep investigation mode to enhance reasoning
      ...(mode === AnalysisMode.DeepInvestigation ? {
        thinkingConfig: { thinkingBudget: 16384 }
      } : {})
    },
    history: cleanHistory
  });

  const parts: Part[] = [{ text }];
  
  // Add attachments
  if (attachments && attachments.length > 0) {
    attachments.forEach(att => {
      parts.push({
        inlineData: {
          mimeType: att.mimeType,
          data: att.data
        }
      });
    });
  }

  // Add sub-agent instructions if attachments exist
  if (attachments.length > 0) {
    parts.push({ text: `\n[SYSTEM NOTE: Run FORENSIC_AGENT_PROMPT on the attached media first. Then integrate findings into the Main Report.]\n${FORENSIC_AGENT_PROMPT}` });
  }

  const result = await chat.sendMessageStream({
    message: parts
  });

  let fullText = "";
  let finalGroundingChunks: GroundingChunk[] = [];

  for await (const chunk of result) {
    const chunkText = chunk.text;
    if (chunkText) {
      fullText += chunkText;
      onStream(chunkText);
    }
    
    // Collect grounding metadata if available
    const groundingMetadata = chunk.candidates?.[0]?.groundingMetadata;
    if (groundingMetadata?.groundingChunks) {
      finalGroundingChunks = [
        ...finalGroundingChunks, 
        ...(groundingMetadata.groundingChunks as unknown as GroundingChunk[])
      ];
    }
  }

  return {
    text: fullText,
    groundingChunks: finalGroundingChunks
  };
};