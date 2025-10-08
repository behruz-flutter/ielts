import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { tests, testParts, questions } from '@/db/schema';
import { eq, desc } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');

    // Single test with nested parts and questions
    if (id) {
      if (!id || isNaN(parseInt(id))) {
        return NextResponse.json({ 
          error: "Valid ID is required",
          code: "INVALID_ID" 
        }, { status: 400 });
      }

      const test = await db.select()
        .from(tests)
        .where(eq(tests.id, parseInt(id)))
        .limit(1);

      if (test.length === 0) {
        return NextResponse.json({ 
          error: 'Test not found',
          code: 'TEST_NOT_FOUND' 
        }, { status: 404 });
      }

      // Fetch parts for this test
      const parts = await db.select()
        .from(testParts)
        .where(eq(testParts.testId, parseInt(id)))
        .orderBy(testParts.partNumber);

      // Fetch questions for each part
      const partsWithQuestions = await Promise.all(
        parts.map(async (part) => {
          const partQuestions = await db.select()
            .from(questions)
            .where(eq(questions.partId, part.id))
            .orderBy(questions.questionNumber);

          return {
            id: part.id,
            partNumber: part.partNumber,
            title: part.title,
            instructions: part.instructions,
            content: part.content,
            audioUrl: part.audioUrl,
            listeningScript: part.listeningScript,
            questions: partQuestions
          };
        })
      );

      return NextResponse.json({
        test: {
          ...test[0],
          parts: partsWithQuestions
        }
      });
    }

    // List tests with optional details
    const limit = Math.min(parseInt(searchParams.get('limit') || '10'), 100);
    const offset = parseInt(searchParams.get('offset') || '0');
    const includeDetails = searchParams.get('includeDetails') === 'true';

    const allTests = await db.select()
      .from(tests)
      .orderBy(desc(tests.createdAt))
      .limit(limit)
      .offset(offset);

    const totalTests = await db.select()
      .from(tests);

    if (!includeDetails) {
      return NextResponse.json({
        tests: allTests,
        total: totalTests.length
      });
    }

    // Include nested parts and questions for each test
    const testsWithDetails = await Promise.all(
      allTests.map(async (test) => {
        const parts = await db.select()
          .from(testParts)
          .where(eq(testParts.testId, test.id))
          .orderBy(testParts.partNumber);

        const partsWithQuestions = await Promise.all(
          parts.map(async (part) => {
            const partQuestions = await db.select()
              .from(questions)
              .where(eq(questions.partId, part.id))
              .orderBy(questions.questionNumber);

            return {
              ...part,
              questions: partQuestions
            };
          })
        );

        return {
          ...test,
          parts: partsWithQuestions
        };
      })
    );

    return NextResponse.json({
      tests: testsWithDetails,
      total: totalTests.length
    });

  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + error 
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, description, type, duration, totalMarks, parts } = body;

    // Validation
    if (!title) {
      return NextResponse.json({ 
        error: "Title is required",
        code: "MISSING_TITLE" 
      }, { status: 400 });
    }

    if (type !== 'reading') {
      return NextResponse.json({ 
        error: "Type must be 'reading'",
        code: "INVALID_TYPE" 
      }, { status: 400 });
    }

    if (duration !== 60) {
      return NextResponse.json({ 
        error: "Duration must be 60 minutes",
        code: "INVALID_DURATION" 
      }, { status: 400 });
    }

    if (totalMarks !== 40) {
      return NextResponse.json({ 
        error: "Total marks must be 40",
        code: "INVALID_TOTAL_MARKS" 
      }, { status: 400 });
    }

    if (!parts || !Array.isArray(parts) || parts.length === 0) {
      return NextResponse.json({ 
        error: "Parts array is required",
        code: "MISSING_PARTS" 
      }, { status: 400 });
    }

    // Create test
    const newTest = await db.insert(tests)
      .values({
        title: title.trim(),
        description: description?.trim() || null,
        type,
        duration,
        totalMarks,
        createdAt: new Date().toISOString()
      })
      .returning();

    const testId = newTest[0].id;

    // Create parts and questions
    const createdParts = [];
    for (const part of parts) {
      if (!part.partNumber || !part.title) {
        return NextResponse.json({ 
          error: "Part number and title are required for all parts",
          code: "INVALID_PART_DATA" 
        }, { status: 400 });
      }

      const newPart = await db.insert(testParts)
        .values({
          testId,
          partNumber: part.partNumber,
          title: part.title.trim(),
          instructions: part.instructions?.trim() || null,
          content: part.content?.trim() || null,
          audioUrl: part.audioUrl?.trim() || null,
          listeningScript: part.listeningScript?.trim() || null
        })
        .returning();

      const partId = newPart[0].id;

      // Create questions for this part
      const createdQuestions = [];
      if (part.questions && Array.isArray(part.questions)) {
        for (const question of part.questions) {
          if (!question.questionNumber || !question.questionText || !question.questionType || !question.marks) {
            return NextResponse.json({ 
              error: "Question number, text, type, and marks are required for all questions",
              code: "INVALID_QUESTION_DATA" 
            }, { status: 400 });
          }

          const newQuestion = await db.insert(questions)
            .values({
              partId,
              questionNumber: question.questionNumber,
              questionText: question.questionText.trim(),
              questionType: question.questionType.trim(),
              options: question.options ? JSON.stringify(question.options) : null,
              correctAnswer: question.correctAnswer?.trim() || null,
              marks: question.marks
            })
            .returning();

          createdQuestions.push(newQuestion[0]);
        }
      }

      createdParts.push({
        ...newPart[0],
        questions: createdQuestions
      });
    }

    return NextResponse.json({
      ...newTest[0],
      parts: createdParts
    }, { status: 201 });

  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + error 
    }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json({ 
        error: "Valid ID is required",
        code: "INVALID_ID" 
      }, { status: 400 });
    }

    // Check if test exists
    const existingTest = await db.select()
      .from(tests)
      .where(eq(tests.id, parseInt(id)))
      .limit(1);

    if (existingTest.length === 0) {
      return NextResponse.json({ 
        error: 'Test not found',
        code: 'TEST_NOT_FOUND' 
      }, { status: 404 });
    }

    const body = await request.json();
    const { title, description, duration, totalMarks } = body;

    // Build update object with only provided fields
    const updateData: any = {};
    
    if (title !== undefined) {
      updateData.title = title.trim();
    }
    
    if (description !== undefined) {
      updateData.description = description?.trim() || null;
    }
    
    if (duration !== undefined) {
      if (duration !== 60) {
        return NextResponse.json({ 
          error: "Duration must be 60 minutes",
          code: "INVALID_DURATION" 
        }, { status: 400 });
      }
      updateData.duration = duration;
    }
    
    if (totalMarks !== undefined) {
      if (totalMarks !== 40) {
        return NextResponse.json({ 
          error: "Total marks must be 40",
          code: "INVALID_TOTAL_MARKS" 
        }, { status: 400 });
      }
      updateData.totalMarks = totalMarks;
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ 
        error: "No valid fields to update",
        code: "NO_UPDATE_FIELDS" 
      }, { status: 400 });
    }

    const updatedTest = await db.update(tests)
      .set(updateData)
      .where(eq(tests.id, parseInt(id)))
      .returning();

    return NextResponse.json(updatedTest[0]);

  } catch (error) {
    console.error('PUT error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + error 
    }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json({ 
        error: "Valid ID is required",
        code: "INVALID_ID" 
      }, { status: 400 });
    }

    // Check if test exists
    const existingTest = await db.select()
      .from(tests)
      .where(eq(tests.id, parseInt(id)))
      .limit(1);

    if (existingTest.length === 0) {
      return NextResponse.json({ 
        error: 'Test not found',
        code: 'TEST_NOT_FOUND' 
      }, { status: 404 });
    }

    // Get all parts for this test
    const parts = await db.select()
      .from(testParts)
      .where(eq(testParts.testId, parseInt(id)));

    // Delete all questions for each part
    for (const part of parts) {
      await db.delete(questions)
        .where(eq(questions.partId, part.id));
    }

    // Delete all parts for this test
    await db.delete(testParts)
      .where(eq(testParts.testId, parseInt(id)));

    // Delete the test
    const deletedTest = await db.delete(tests)
      .where(eq(tests.id, parseInt(id)))
      .returning();

    return NextResponse.json({
      message: 'Test deleted successfully',
      test: deletedTest[0]
    });

  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + error 
    }, { status: 500 });
  }
}