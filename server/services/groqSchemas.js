export const DISCOVER_SCHEMA = {
  name: 'career_discovery_response',
  strict: true,
  schema: {
    type: 'object',
    additionalProperties: false,
    required: ['recommendations'],
    properties: {
      recommendations: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: [
            'id',
            'title',
            'matchScore',
            'summary',
            'whyItFits',
            'requiredSkills',
            'nextSteps',
          ],
          properties: {
            id: { type: 'string' },
            title: { type: 'string' },
            matchScore: { type: 'integer' },
            summary: { type: 'string' },
            whyItFits: { type: 'string' },
            requiredSkills: {
              type: 'array',
              items: { type: 'string' },
            },
            nextSteps: {
              type: 'array',
              items: { type: 'string' },
            },
          },
        },
      },
    },
  },
};

export const ROADMAP_SCHEMA = {
  name: 'career_roadmap_response',
  strict: true,
  schema: {
    type: 'object',
    additionalProperties: false,
    required: ['targetRole', 'totalDuration', 'weeklyCommitment', 'phases'],
    properties: {
      targetRole: { type: 'string' },
      totalDuration: { type: 'string' },
      weeklyCommitment: { type: 'string' },
      phases: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['id', 'title', 'timeline', 'learningGoal', 'milestones'],
          properties: {
            id: { type: 'string' },
            title: { type: 'string' },
            timeline: { type: 'string' },
            learningGoal: { type: 'string' },
            milestones: {
              type: 'array',
              items: {
                type: 'object',
                additionalProperties: false,
                required: ['id', 'title', 'description', 'skills', 'tasks'],
                properties: {
                  id: { type: 'string' },
                  title: { type: 'string' },
                  description: { type: 'string' },
                  skills: {
                    type: 'array',
                    items: { type: 'string' },
                  },
                  tasks: {
                    type: 'array',
                    items: { type: 'string' },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
};

export const LEARN_SCHEMA = {
  name: 'learn_upskill_response',
  strict: true,
  schema: {
    type: 'object',
    additionalProperties: false,
    required: [
      'targetRole',
      'nextRecommendedTopic',
      'currentStrengths',
      'skillGaps',
      'resources',
    ],
    properties: {
      targetRole: { type: 'string' },
      nextRecommendedTopic: { type: 'string' },
      currentStrengths: {
        type: 'array',
        items: { type: 'string' },
      },
      skillGaps: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['skill', 'priority', 'reason'],
          properties: {
            skill: { type: 'string' },
            priority: { type: 'string', enum: ['High', 'Medium', 'Nice to Have'] },
            reason: { type: 'string' },
          },
        },
      },
      resources: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: [
            'id',
            'title',
            'provider',
            'resourceType',
            'skill',
            'level',
            'duration',
            'description',
          ],
          properties: {
            id: { type: 'string' },
            title: { type: 'string' },
            provider: { type: 'string' },
            resourceType: { type: 'string' },
            skill: { type: 'string' },
            level: {
              type: 'string',
              enum: ['Beginner', 'Intermediate', 'Advanced'],
            },
            duration: { type: 'string' },
            description: { type: 'string' },
          },
        },
      },
    },
  },
};

export const PROJECTS_SCHEMA = {
  name: 'project_ideas_response',
  strict: true,
  schema: {
    type: 'object',
    additionalProperties: false,
    required: ['targetRole', 'projects'],
    properties: {
      targetRole: { type: 'string' },
      projects: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: [
            'id',
            'title',
            'difficulty',
            'estimatedTime',
            'problemStatement',
            'description',
            'whyItHelps',
            'techStack',
            'steps',
            'deliverables',
          ],
          properties: {
            id: { type: 'string' },
            title: { type: 'string' },
            difficulty: {
              type: 'string',
              enum: ['Beginner', 'Intermediate', 'Advanced'],
            },
            estimatedTime: { type: 'string' },
            problemStatement: { type: 'string' },
            description: { type: 'string' },
            whyItHelps: { type: 'string' },
            techStack: {
              type: 'array',
              items: { type: 'string' },
            },
            steps: {
              type: 'array',
              items: { type: 'string' },
            },
            deliverables: {
              type: 'array',
              items: { type: 'string' },
            },
          },
        },
      },
    },
  },
};

export const RESUME_SCHEMA = {
  name: 'resume_analysis_response',
  strict: true,
  schema: {
    type: 'object',
    additionalProperties: false,
    required: [
      'overallScore',
      'summary',
      'targetRoleFit',
      'strengths',
      'gaps',
      'improvedBullets',
      'linkedinGuidance',
    ],
    properties: {
      overallScore: { type: 'integer' },
      summary: { type: 'string' },
      targetRoleFit: { type: 'string' },
      strengths: {
        type: 'array',
        items: { type: 'string' },
      },
      gaps: {
        type: 'array',
        items: { type: 'string' },
      },
      improvedBullets: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['original', 'improved', 'reason'],
          properties: {
            original: { type: 'string' },
            improved: { type: 'string' },
            reason: { type: 'string' },
          },
        },
      },
      linkedinGuidance: {
        type: 'object',
        additionalProperties: false,
        required: ['headline', 'aboutSummary', 'keywords'],
        properties: {
          headline: { type: 'string' },
          aboutSummary: { type: 'string' },
          keywords: {
            type: 'array',
            items: { type: 'string' },
          },
        },
      },
    },
  },
};

export const SUMMARY_SCHEMA = {
  name: 'professional_summary_response',
  strict: true,
  schema: {
    type: 'object',
    additionalProperties: false,
    required: ['headline', 'resumeSummary', 'linkedinAbout', 'topKeywords'],
    properties: {
      headline: { type: 'string' },
      resumeSummary: { type: 'string' },
      linkedinAbout: { type: 'string' },
      topKeywords: {
        type: 'array',
        items: { type: 'string' },
      },
    },
  },
};

export const INTERVIEW_SCHEMA = {
  name: 'interview_prep_response',
  strict: true,
  schema: {
    type: 'object',
    additionalProperties: false,
    required: ['targetRole', 'skillsToBuildBeforeApplying', 'questions'],
    properties: {
      targetRole: { type: 'string' },
      skillsToBuildBeforeApplying: {
        type: 'array',
        items: { type: 'string' },
      },
      questions: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['id', 'category', 'question', 'whatTheyLookFor', 'sampleApproach'],
          properties: {
            id: { type: 'string' },
            category: {
              type: 'string',
              enum: ['Technical', 'Project Deep-Dive', 'Behavioral'],
            },
            question: { type: 'string' },
            whatTheyLookFor: { type: 'string' },
            sampleApproach: { type: 'string' },
          },
        },
      },
    },
  },
};

export const OPPORTUNITY_PITCH_SCHEMA = {
  name: 'opportunity_pitch_response',
  strict: true,
  schema: {
    type: 'object',
    additionalProperties: false,
    required: ['fitSummary', 'applicationPitch', 'keyTalkingPoints', 'prepChecklist'],
    properties: {
      fitSummary: { type: 'string' },
      applicationPitch: { type: 'string' },
      keyTalkingPoints: {
        type: 'array',
        items: { type: 'string' },
      },
      prepChecklist: {
        type: 'array',
        items: { type: 'string' },
      },
    },
  },
};

export const ROLE_FIT_SCHEMA = {
  name: 'role_fit_response',
  strict: true,
  schema: {
    type: 'object',
    additionalProperties: false,
    required: [
      'fitScore',
      'fitSummary',
      'matchingStrengths',
      'missingGaps',
      'resumeTweaks',
      'coverNote',
    ],
    properties: {
      fitScore: { type: 'integer' },
      fitSummary: { type: 'string' },
      matchingStrengths: {
        type: 'array',
        items: { type: 'string' },
      },
      missingGaps: {
        type: 'array',
        items: { type: 'string' },
      },
      resumeTweaks: {
        type: 'array',
        items: { type: 'string' },
      },
      coverNote: { type: 'string' },
    },
  },
};
