"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, XCircle, Trophy, Coins, Zap } from "lucide-react";
import { useCustomer } from "autumn-js/react";
import { useSession } from "@/lib/auth-client";
import { TestResults } from "./TestResults";
import { usePremiumStatus } from "@/hooks/usePremiumStatus";
import { PremiumPaywall } from "./PremiumPaywall";

interface Question {
  questionNumber: number;
  questionText: string;
  questionType: "multiple-choice" | "true-false-not-given" | "fill-blank";
  options?: string[];
  correctAnswer: string;
}

interface Part {
  partNumber: number;
  title: string;
  instructions: string;
  content: string;
  questions: Question[];
}

interface Test {
  id: number;
  title: string;
  type: string;
  description: string;
  parts: Part[];
}

export function ReadingTest({ test, onComplete }: { test: Test; onComplete?: () => void }) {
  const [currentPart, setCurrentPart] = useState(0);
  const [answers, setAnswers] = useState<Record<number, Record<number, string>>>({});
  const [questionScores, setQuestionScores] = useState<Record<number, { correct: boolean; marks: number }>>({});
  const [submitting, setSubmitting] = useState(false);
  const [testResult, setTestResult] = useState<any>(null);
  const [balanceCharged, setBalanceCharged] = useState(false);
  const router = useRouter();
  const { customer, track, check, isLoading: customerLoading, refetch } = useCustomer();
  const { data: session } = useSession();
  const { hasPremium, isLoading: premiumLoading } = usePremiumStatus();

  // Charge balance when entering test
  useEffect(() => {
    const chargeBalance = async () => {
      if (session && customer && hasUnitAccess && !balanceCharged) {
        try {
          await track({ 
            featureId: "units", 
            value: READING_UNIT_COST, 
            idempotencyKey: `reading-${test.id}-${session.user.id}-entry` 
          });
          await refetch();
          setBalanceCharged(true);
          toast.success(`${READING_UNIT_COST}B deducted. Test started!`);
        } catch (error) {
          console.error("Failed to charge balance:", error);
          toast.error("Failed to charge balance. Please try again.");
        }
      }
    };

    chargeBalance();
  }, [session, customer, hasUnitAccess, balanceCharged, test.id, track, refetch]);

  const part = test.parts[currentPart];

  // Calculate real-time score
  const currentScore = Object.values(questionScores).reduce((sum, q) => sum + (q.correct ? q.marks : 0), 0);
  const totalQuestions = test.parts.reduce((sum, p) => sum + p.questions.length, 0);
  const answeredQuestions = Object.keys(questionScores).length;

  // Unit cost for reading tests
  const READING_UNIT_COST = 2;
  
  // Check unit access
  const hasUnitAccess = customer ? check({ featureId: "units", requiredBalance: READING_UNIT_COST }) : false;
  const unitsBalance = customer?.features?.units?.balance || 0;

  // Add helper function to get question type badge
  const getQuestionTypeBadge = (type: string) => {
    const badges = {
      "multiple-choice": { 
        label: "📝 Multiple Choice (Choose 1 of 4)", 
        color: "bg-blue-100 text-blue-800 border-2 border-blue-300",
        icon: "🔵"
      },
      "true-false-not-given": { 
        label: "✓ True/False/Not Given (Pick One)", 
        color: "bg-purple-100 text-purple-800 border-2 border-purple-300",
        icon: "🟣"
      },
      "fill-blank": { 
        label: "✍️ Written Answer (Type Your Answer)", 
        color: "bg-green-100 text-green-800 border-2 border-green-300",
        icon: "📋"
      }
    };
    return badges[type as keyof typeof badges] || badges["multiple-choice"];
  };

  const handleAnswer = (questionNum: number, answer: string) => {
    setAnswers((prev) => ({
      ...prev,
      [currentPart]: {
        ...(prev[currentPart] || {}),
        [questionNum]: answer,
      },
    }));

    // Find the question to get correct answer and marks
    const question = part.questions.find(q => q.questionNumber === questionNum);
    if (question && question.correctAnswer) {
      const isCorrect = answer.trim().toLowerCase() === question.correctAnswer.trim().toLowerCase();
      
      // Immediate scoring
      setQuestionScores(prev => ({
        ...prev,
        [questionNum]: {
          correct: isCorrect,
          marks: question.marks || 1
        }
      }));

      // Visual feedback
      if (isCorrect) {
        toast.success(`✓ Correct! +${question.marks || 1} point${question.marks !== 1 ? 's' : ''}`, {
          duration: 2000,
          className: "bg-green-50 border-green-200"
        });
      } else {
        toast.error(`✗ Incorrect`, {
          duration: 2000,
          className: "bg-red-50 border-red-200"
        });
      }
    }
  };

  const handleSubmit = async () => {
    // Check authentication
    if (!session) {
      toast.error("Please login to submit your test");
      router.push(`/login?redirect=${encodeURIComponent(window.location.pathname)}`);
      return;
    }

    // Balance already charged on entry, just submit
    try {
      setSubmitting(true);
      const token = localStorage.getItem("bearer_token");
      
      // Flatten answers to match API format
      const flatAnswers: Record<string, string> = {};
      Object.values(answers).forEach(partAnswers => {
        Object.entries(partAnswers).forEach(([qNum, answer]) => {
          flatAnswers[qNum] = answer;
        });
      });

      const res = await fetch(`/api/tests/${test.id}/submit`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ answers: flatAnswers }),
      });

      if (!res.ok) throw new Error("Submission failed");

      const result = await res.json();
      
      toast.success(`Test submitted successfully!`);
      
      // Show results
      setTestResult(result.result);
      
      // Call onComplete callback
      if (onComplete) {
        await onComplete();
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to submit test");
    } finally {
      setSubmitting(false);
    }
  };

  // Show loading state
  if (customerLoading || premiumLoading) {
    return (
      <div className="container mx-auto px-4 py-10">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[var(--brand-primary)] mx-auto mb-4"></div>
            <p className="text-gray-600">Loading...</p>
          </div>
        </div>
      </div>
    );
  }

  // Show premium paywall for Part 2 and Part 3 if user doesn't have premium
  if (part.partNumber >= 2 && !hasPremium) {
    return <PremiumPaywall partNumber={part.partNumber} testType="reading" />;
  }

  // Show results if available
  if (testResult) {
    return <TestResults result={testResult} />;
  }

  // Show upgrade prompt if no units
  if (customer && !hasUnitAccess) {
    return (
      <div className="min-h-screen bg-[var(--background-light)] py-8">
        <div className="container mx-auto px-4 max-w-2xl">
          <div className="bg-white rounded-lg shadow-lg p-8 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-amber-100 rounded-full mb-4">
              <Coins className="w-8 h-8 text-amber-600" />
            </div>
            <h2 className="text-2xl font-bold mb-2">Insufficient Units</h2>
            <p className="text-gray-600 mb-6">
              You need <strong>{READING_UNIT_COST} units</strong> to take this reading test.<br />
              Current balance: <strong>{unitsBalance} units</strong>
            </p>
            <div className="bg-gray-50 rounded-lg p-6 mb-6">
              <div className="flex items-center justify-center gap-2 mb-4">
                <Zap className="w-5 h-5 text-[var(--brand-primary)]" />
                <span className="font-semibold">Unit Packages:</span>
              </div>
              <div className="space-y-2 text-left max-w-sm mx-auto">
                <div className="flex justify-between">
                  <span>One Shot</span>
                  <span className="font-bold">10 units - 20,000 сум</span>
                </div>
                <div className="flex justify-between">
                  <span>Quick Preparation</span>
                  <span className="font-bold">40 units - 60,000 сум</span>
                </div>
                <div className="flex justify-between">
                  <span>Full Practice</span>
                  <span className="font-bold">100 units - 120,000 сум</span>
                </div>
              </div>
            </div>
            <div className="flex gap-4 justify-center">
              <button
                onClick={() => router.push("/pricing")}
                className="btn-primary"
              >
                Purchase Units
              </button>
              <button
                onClick={() => router.push("/tests")}
                className="btn-secondary"
              >
                Back to Tests
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--background-light)] py-8">
      <div className="container mx-auto px-4 max-w-6xl">
        {/* Unit balance indicator */}
        {customer && (
          <div className="bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-200 rounded-lg p-4 mb-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Coins className="w-6 h-6 text-amber-600" />
                <div>
                  <span className="text-sm font-medium text-amber-900">
                    Units Balance: <strong className="text-xl">{unitsBalance} U</strong>
                  </span>
                  <p className="text-xs text-amber-700 mt-1">
                    This test costs <strong>{READING_UNIT_COST} units</strong>
                  </p>
                </div>
              </div>
              <button
                onClick={() => router.push("/pricing")}
                className="text-sm font-medium text-[var(--brand-primary)] hover:underline"
              >
                Purchase More
              </button>
            </div>
          </div>
        )}

        {/* Header with Live Score */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold mb-2">{test.title}</h1>
              <p className="text-gray-600 mb-4">{test.description}</p>
              <div className="flex items-center gap-4 text-sm text-gray-600">
                <span>Part {currentPart + 1} of {test.parts.length}</span>
                <span>•</span>
                <span>{part.questions.length} questions</span>
              </div>
            </div>

            {/* Live Score Display */}
            <div className="bg-gradient-to-br from-[var(--brand-primary)] to-purple-600 text-white rounded-lg p-6 min-w-[200px] text-center">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Trophy className="w-5 h-5" />
                <span className="text-sm font-medium opacity-90">Current Score</span>
              </div>
              <div className="text-4xl font-bold mb-1">{currentScore}</div>
              <div className="text-sm opacity-80">
                {answeredQuestions}/{totalQuestions} answered
              </div>
              <div className="mt-3 pt-3 border-t border-white/20">
                <div className="text-xs opacity-80 mb-1">Progress</div>
                <div className="w-full bg-white/20 rounded-full h-2">
                  <div 
                    className="bg-white h-2 rounded-full transition-all duration-300"
                    style={{ width: `${(answeredQuestions / totalQuestions) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Passage */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-bold mb-2">{part.title}</h2>
            <p className="text-sm text-gray-600 mb-4">{part.instructions}</p>
            <div className="prose max-w-none">
              <div className="whitespace-pre-wrap text-gray-800 leading-relaxed">
                {part.content}
              </div>
            </div>
          </div>

          {/* Questions with Real-time Feedback */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-bold mb-4">Questions</h3>
            <div className="space-y-8">
              {part.questions.map((q) => {
                const isAnswered = !!answers[currentPart]?.[q.questionNumber];
                const score = questionScores[q.questionNumber];
                const typeBadge = getQuestionTypeBadge(q.questionType);
                
                return (
                  <div key={q.questionNumber} className={`border-2 rounded-xl p-5 transition-all ${
                    score ? (score.correct ? 'bg-green-50 border-green-300' : 'bg-red-50 border-red-300') : 'border-gray-200 hover:border-gray-300'
                  }`}>
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-3">
                          <span className={`text-sm font-bold px-4 py-2 rounded-lg ${typeBadge.color}`}>
                            {typeBadge.label}
                          </span>
                        </div>
                        <p className="font-semibold text-lg text-gray-900">
                          Question {q.questionNumber}: {q.questionText}
                        </p>
                      </div>
                      {score && (
                        <div className="flex items-center gap-1 ml-2">
                          {score.correct ? (
                            <CheckCircle2 className="w-6 h-6 text-green-600" />
                          ) : (
                            <XCircle className="w-6 h-6 text-red-600" />
                          )}
                          <span className={`text-lg font-bold ${
                            score.correct ? 'text-green-700' : 'text-red-700'
                          }`}>
                            {score.correct ? `+${score.marks}` : '0'}
                          </span>
                        </div>
                      )}
                    </div>
                    
                    {q.questionType === "multiple-choice" && q.options ? (
                      <div className="space-y-3 mt-4">
                        <p className="text-sm font-semibold text-blue-700 mb-3 bg-blue-50 px-3 py-2 rounded">
                          🔵 SELECT ONE OF THE 4 OPTIONS BELOW:
                        </p>
                        {q.options.map((option, idx) => {
                          const isSelected = answers[currentPart]?.[q.questionNumber] === option;
                          return (
                            <label 
                              key={idx} 
                              className={`flex items-start gap-3 p-4 border-3 rounded-lg cursor-pointer transition-all ${
                                isSelected 
                                  ? 'border-blue-600 bg-blue-100 shadow-md' 
                                  : 'border-blue-200 hover:bg-blue-50 hover:border-blue-400'
                              }`}
                            >
                              <input
                                type="radio"
                                name={`q-${currentPart}-${q.questionNumber}`}
                                value={option}
                                checked={isSelected}
                                onChange={(e) => handleAnswer(q.questionNumber, e.target.value)}
                                className="w-5 h-5 text-blue-600 mt-0.5"
                              />
                              <span className="font-medium text-base">
                                <strong className="text-blue-700">{String.fromCharCode(65 + idx)})</strong> {option}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    ) : q.questionType === "true-false-not-given" ? (
                      <div className="space-y-3 mt-4">
                        <p className="text-sm font-semibold text-purple-700 mb-3 bg-purple-50 px-3 py-2 rounded">
                          🟣 PICK ONE OPTION:
                        </p>
                        {["True", "False", "Not Given"].map((option) => {
                          const isSelected = answers[currentPart]?.[q.questionNumber] === option;
                          return (
                            <label 
                              key={option} 
                              className={`flex items-center gap-3 p-4 border-3 rounded-lg cursor-pointer transition-all ${
                                isSelected 
                                  ? 'border-purple-600 bg-purple-100 shadow-md' 
                                  : 'border-purple-200 hover:bg-purple-50 hover:border-purple-400'
                              }`}
                            >
                              <input
                                type="radio"
                                name={`q-${currentPart}-${q.questionNumber}`}
                                value={option}
                                checked={isSelected}
                                onChange={(e) => handleAnswer(q.questionNumber, e.target.value)}
                                className="w-5 h-5 text-purple-600"
                              />
                              <span className="font-semibold text-base text-purple-900">{option}</span>
                            </label>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="mt-4">
                        <p className="text-sm font-semibold text-green-700 mb-3 bg-green-50 px-3 py-2 rounded">
                          📋 WRITE YOUR ANSWER IN THE BOX BELOW:
                        </p>
                        <input
                          type="text"
                          value={answers[currentPart]?.[q.questionNumber] || ""}
                          onChange={(e) => handleAnswer(q.questionNumber, e.target.value)}
                          onBlur={(e) => {
                            if (e.target.value) {
                              handleAnswer(q.questionNumber, e.target.value);
                            }
                          }}
                          placeholder="Type your written answer here..."
                          className="w-full px-5 py-4 border-3 border-green-300 rounded-lg focus:border-green-600 focus:ring-4 focus:ring-green-200 transition-all text-base font-medium bg-white"
                        />
                        <p className="text-xs text-green-600 mt-2 italic">✍️ Write your complete answer in the text box above</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between mt-6">
          <button
            onClick={() => setCurrentPart((p) => Math.max(0, p - 1))}
            disabled={currentPart === 0}
            className="px-6 py-2 border rounded-full disabled:opacity-50"
          >
            Previous Part
          </button>
          {currentPart < test.parts.length - 1 ? (
            <button
              onClick={() => setCurrentPart((p) => p + 1)}
              className="btn-primary"
            >
              Next Part
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="btn-primary disabled:opacity-50"
            >
              {submitting ? "Submitting..." : "Submit Test"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}