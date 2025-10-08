"use client";

import { useRouter } from 'next/navigation';
import { Headphones, BookOpen, PenTool, Mic } from 'lucide-react';

export default function TestSelectionPage({ params }: { params: { testId: string } }) {
  const router = useRouter();
  const testId = params.testId;

  const testTypes = [
    {
      id: 'listening',
      title: 'Listening',
      description: 'Test your ability to understand spoken English in various contexts',
      icon: Headphones,
      color: 'from-blue-500 to-blue-600',
      path: `/tests/listening?testId=${testId}`
    },
    {
      id: 'reading',
      title: 'Reading',
      description: 'Assess your reading comprehension with diverse question types',
      icon: BookOpen,
      color: 'from-green-500 to-green-600',
      path: `/tests/reading?testId=${testId}`
    },
    {
      id: 'writing',
      title: 'Writing',
      description: 'Demonstrate your writing skills with academic tasks',
      icon: PenTool,
      color: 'from-purple-500 to-purple-600',
      path: `/tests/writing?testId=${testId}`
    },
    {
      id: 'speaking',
      title: 'Speaking',
      description: 'Practice speaking with AI-powered feedback and scoring',
      icon: Mic,
      color: 'from-red-500 to-red-600',
      path: `/tests/speaking?testId=${testId}`
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-12 px-4">
      <div className="container mx-auto max-w-6xl">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold mb-4" style={{ fontFamily: 'var(--font-heading)' }}>
            Real IELTS Exam #{testId}
          </h1>
          <p className="text-xl text-gray-600">
            Select a test section to begin
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {testTypes.map((type) => {
            const Icon = type.icon;
            return (
              <button
                key={type.id}
                onClick={() => router.push(type.path)}
                className="group relative bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2 overflow-hidden"
              >
                <div className={`absolute inset-0 bg-gradient-to-br ${type.color} opacity-0 group-hover:opacity-10 transition-opacity duration-300`}></div>
                
                <div className="relative z-10">
                  <div className={`w-20 h-20 rounded-full bg-gradient-to-br ${type.color} flex items-center justify-center mb-6 mx-auto group-hover:scale-110 transition-transform duration-300`}>
                    <Icon className="w-10 h-10 text-white" />
                  </div>
                  
                  <h2 className="text-3xl font-bold mb-3" style={{ fontFamily: 'var(--font-heading)' }}>
                    {type.title}
                  </h2>
                  
                  <p className="text-gray-600 mb-6">
                    {type.description}
                  </p>
                  
                  <div className={`inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r ${type.color} text-white font-semibold group-hover:gap-4 transition-all duration-300`}>
                    Start Test
                    <span className="text-xl">→</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="text-center">
          <button
            onClick={() => router.push('/')}
            className="btn-secondary"
          >
            Back to Home
          </button>
        </div>
      </div>
    </div>
  );
}