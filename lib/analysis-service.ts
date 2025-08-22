import { geminiService } from "./gemini"
import type { Analysis, Question, Assumption } from "@/app/page"

export interface AnalysisRequest {
  requirement: string
}

export interface AnalysisResponse extends Analysis {}

export class AnalysisService {
  async analyzeRequirement(requirement: string): Promise<Analysis> {
    const prompt = `
You are an expert software requirements analyst. Analyze the following feature requirement and extract structured information.

REQUIREMENT:
${requirement}

Your task is to analyze this requirement and provide a comprehensive breakdown. Extract:

1. GOALS: Main objectives and desired outcomes (3-5 specific, measurable goals)
2. CONSTRAINTS: Technical, business, or regulatory limitations (2-4 constraints)
3. DEPENDENCIES: External systems, libraries, or prerequisites (2-4 dependencies)
4. EDGE CASES: Potential failure scenarios or unusual situations (3-5 edge cases)
5. ACCEPTANCE CRITERIA: Testable conditions that define success (3-6 criteria)
6. QUESTIONS: Critical questions to clarify ambiguous aspects (2-4 questions with priority levels)
7. ASSUMPTIONS: Implicit assumptions made during analysis (2-4 assumptions with confidence scores)

For QUESTIONS, assign priority levels: "critical", "important", or "nice-to-have"
For ASSUMPTIONS, provide confidence scores between 0.0 and 1.0

Respond with this exact JSON structure:
{
  "goals": ["goal1", "goal2", ...],
  "constraints": ["constraint1", "constraint2", ...],
  "dependencies": ["dependency1", "dependency2", ...],
  "edgeCases": ["edgeCase1", "edgeCase2", ...],
  "acceptanceCriteria": ["criteria1", "criteria2", ...],
  "questions": [
    {
      "id": "q1",
      "text": "Question text?",
      "priority": "critical|important|nice-to-have"
    }
  ],
  "assumptions": [
    {
      "id": "a1",
      "text": "Assumption text",
      "confidence": 0.8,
      "accepted": true
    }
  ]
}

Important: Provide realistic, specific, and actionable analysis based on the requirement. Make assumptions reasonable and well-founded.`

    try {
      const response = await geminiService.generateStructuredResponse<AnalysisResponse>(prompt)
      
      // Validate and ensure all required fields are present
      const analysis: Analysis = {
        goals: response.goals || [],
        constraints: response.constraints || [],
        dependencies: response.dependencies || [],
        edgeCases: response.edgeCases || [],
        acceptanceCriteria: response.acceptanceCriteria || [],
        questions: (response.questions || []).map((q, index) => ({
          id: q.id || `q${index + 1}`,
          text: q.text,
          priority: q.priority as Question["priority"],
          answer: undefined,
        })),
        assumptions: (response.assumptions || []).map((a, index) => ({
          id: a.id || `a${index + 1}`,
          text: a.text,
          confidence: Math.max(0, Math.min(1, a.confidence || 0.5)), // Clamp to [0,1]
          accepted: a.accepted !== false, // Default to true
        })),
      }

      return analysis
    } catch (error) {
      console.error("Error analyzing requirement:", error)
      throw error
    }
  }

  async generateAdditionalQuestions(
    requirement: string, 
    currentAnalysis: Analysis, 
    answeredQuestions: Question[]
  ): Promise<Question[]> {
    const answeredQuestionsText = answeredQuestions
      .map(q => `Q: ${q.text}\nA: ${q.answer}`)
      .join("\n\n")

    const prompt = `
Based on the following requirement and current analysis, generate additional clarifying questions.

REQUIREMENT:
${requirement}

CURRENT ANALYSIS:
- Goals: ${currentAnalysis.goals.join(", ")}
- Constraints: ${currentAnalysis.constraints.join(", ")}
- Dependencies: ${currentAnalysis.dependencies.join(", ")}

ANSWERED QUESTIONS:
${answeredQuestionsText}

Generate 1-3 new questions that would help clarify remaining ambiguities or improve the implementation approach. Focus on technical details, user experience, or business logic that hasn't been addressed.

Respond with JSON:
{
  "questions": [
    {
      "id": "new_q1",
      "text": "Question text?",
      "priority": "critical|important|nice-to-have"
    }
  ]
}`

    try {
      const response = await geminiService.generateStructuredResponse<{ questions: Question[] }>(prompt)
      
      return (response.questions || []).map((q, index) => ({
        id: q.id || `new_q${Date.now()}_${index}`,
        text: q.text,
        priority: q.priority as Question["priority"],
        answer: undefined,
      }))
    } catch (error) {
      console.error("Error generating additional questions:", error)
      return []
    }
  }

  async refineAnalysis(
    requirement: string,
    currentAnalysis: Analysis,
    answeredQuestions: Question[],
    acceptedAssumptions: Assumption[]
  ): Promise<Partial<Analysis>> {
    const answeredQuestionsText = answeredQuestions
      .filter(q => q.answer?.trim())
      .map(q => `Q: ${q.text}\nA: ${q.answer}`)
      .join("\n\n")

    const acceptedAssumptionsText = acceptedAssumptions
      .filter(a => a.accepted)
      .map(a => `- ${a.text} (confidence: ${Math.round(a.confidence * 100)}%)`)
      .join("\n")

    const prompt = `
Refine the analysis based on new information from answered questions and accepted assumptions.

ORIGINAL REQUIREMENT:
${requirement}

CURRENT ANALYSIS:
Goals: ${currentAnalysis.goals.join(", ")}
Constraints: ${currentAnalysis.constraints.join(", ")}
Dependencies: ${currentAnalysis.dependencies.join(", ")}
Edge Cases: ${currentAnalysis.edgeCases.join(", ")}
Acceptance Criteria: ${currentAnalysis.acceptanceCriteria.join(", ")}

NEW INFORMATION:
${answeredQuestionsText}

ACCEPTED ASSUMPTIONS:
${acceptedAssumptionsText}

Based on this new information, provide refined versions of goals, constraints, dependencies, edge cases, and acceptance criteria. Only include fields that should be updated.

Respond with JSON containing only the fields that need updates:
{
  "goals": ["updated goals if needed"],
  "constraints": ["updated constraints if needed"],
  "dependencies": ["updated dependencies if needed"],
  "edgeCases": ["updated edge cases if needed"],
  "acceptanceCriteria": ["updated acceptance criteria if needed"]
}`

    try {
      const response = await geminiService.generateStructuredResponse<Partial<Analysis>>(prompt)
      return response
    } catch (error) {
      console.error("Error refining analysis:", error)
      return {}
    }
  }
}

export const analysisService = new AnalysisService()
