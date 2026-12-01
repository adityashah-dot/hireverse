export interface AssessmentGenerationJob {
  assessmentId: string
  candidateId: string
  jobTitle: string
  skills: string[]
  experienceLevel: string
  questionCount: number
  jobId: string
  difficultyMix?: { easy: number; medium: number; hard: number }
  focusTopics?: string[]
  candidateContext?: {
    matchingSkills?: string[]
    missingSkills?: string[]
    yearsExperience?: number
  }
  emailData: {
    to: string
    candidateName: string
    jobTitle: string
    companyName: string
    assessmentUrl: string
    duration: number
    expiresAt: string
    customMessage?: string
    from?: string
    replyTo?: string
  }
}
