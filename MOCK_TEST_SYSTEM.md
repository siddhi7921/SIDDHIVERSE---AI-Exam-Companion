# Mock Test System - Complete Guide

## Overview
SIDDHIVERSE now features a fully functional AI-powered mock test system that generates custom tests from uploaded study materials and provides detailed AI evaluation with feedback.

## Features

### 1. Test Generation
- **AI-Powered**: Automatically generates tests from processed study materials
- **Customizable**: Choose difficulty level (Easy, Medium, Hard)
- **Flexible**: Select number of questions (5, 10, 15, or 20)
- **Material-Based**: Tests are created from your uploaded PDFs and notes

### 2. Test Taking Experience
- **Timer**: Countdown timer for each test
- **Question Navigator**: Jump to any question instantly
- **Progress Tracking**: See how many questions you've answered
- **Auto-Submit**: Test automatically submits when time runs out
- **Save Answers**: All answers are saved as you type

### 3. AI Evaluation
- **Intelligent Scoring**: Gemini AI evaluates each answer
- **Detailed Feedback**: Get specific feedback on what was correct and what needs improvement
- **Partial Credit**: AI awards partial marks for partially correct answers
- **Personalized Tips**: Receive suggestions on how to improve

### 4. Results & Analytics
- **Score Breakdown**: See your score, percentage, and grade
- **Question-by-Question Review**: Review each question with your answer, expected answer, and AI feedback
- **Performance Analysis**: Get motivational messages based on your performance
- **Exam Readiness Update**: Your exam readiness score updates based on test performance

## User Flow

### Step 1: Upload Study Materials
1. Go to "Study Materials" page
2. Upload PDF files (notes, textbooks, previous year papers)
3. Wait for AI processing to complete

### Step 2: Generate Mock Test
1. Go to "Mock Tests" page
2. Click "Generate New Mock Test"
3. Select:
   - Study material (from your uploaded files)
   - Difficulty level (Easy/Medium/Hard)
   - Number of questions (5/10/15/20)
4. Click "Generate Mock Test"
5. Wait for AI to create your custom test

### Step 3: Take the Test
1. Click "Start Test" on any available test
2. Answer questions one by one
3. Use the question navigator to jump between questions
4. Monitor the timer in the top right
5. Click "Submit Test" when finished (or it auto-submits when time runs out)

### Step 4: View Results
1. After submission, you're redirected to results page
2. See your overall score, percentage, and grade
3. Review each question with:
   - Your answer
   - Expected answer
   - AI feedback
   - Marks awarded
4. Read performance analysis and tips

## Technical Implementation

### Frontend Components

#### MockTestsPage.tsx
- Lists all available tests
- Provides test generation interface
- Shows test cards with difficulty, marks, and duration

#### TakeTestPage.tsx
- Full test-taking interface
- Timer countdown
- Question navigator
- Answer input with autosave
- Submit functionality

#### TestResultsPage.tsx
- Results display with score and grade
- Detailed question-by-question feedback
- Performance analysis
- Navigation back to tests or dashboard

### Backend Edge Functions

#### generate_mock_test
**Purpose**: Creates a new mock test from study material

**Input**:
```json
{
  "materialId": "uuid",
  "difficulty": "easy|medium|hard",
  "questionCount": 5-20
}
```

**Process**:
1. Fetches study material details
2. Queries generated questions matching material and difficulty
3. Calculates total marks
4. Creates mock test record
5. Returns test details

**Output**:
```json
{
  "success": true,
  "test": { /* test object */ },
  "questionCount": 10
}
```

#### evaluate_test
**Purpose**: Evaluates test answers using AI and saves results

**Input**:
```json
{
  "testId": "uuid",
  "answers": {
    "question_id_1": "user answer 1",
    "question_id_2": "user answer 2"
  }
}
```

**Process**:
1. Fetches test and questions
2. For each question:
   - Sends to Gemini AI for evaluation
   - Gets score and feedback
   - Stores evaluation
3. Calculates total score and percentage
4. Saves test attempt
5. Updates user's exam readiness score

**Output**:
```json
{
  "success": true,
  "attemptId": "uuid",
  "score": 75,
  "totalMarks": 100,
  "percentage": 75.0
}
```

### AI Evaluation Prompt

The system uses Gemini 2.0 Flash for evaluation with this prompt structure:

```
You are an exam evaluator. Evaluate the following answer:

Question: [question text]
Expected Answer: [model answer]
Student's Answer: [user's answer]
Maximum Marks: [marks]

Provide:
1. Score (0 to [marks])
2. Brief feedback (2-3 sentences) on what was correct, what was missing, and how to improve

Format your response as JSON:
{
  "score": <number>,
  "feedback": "<string>"
}
```

### Database Schema

#### mock_tests table
```sql
- id: uuid (primary key)
- user_id: uuid (references profiles)
- title: text
- difficulty: enum (easy, medium, hard)
- total_marks: integer
- duration_minutes: integer
- question_ids: uuid[] (array of question IDs)
- created_at: timestamptz
```

#### test_attempts table
```sql
- id: uuid (primary key)
- test_id: uuid (references mock_tests)
- user_id: uuid (references profiles)
- answers: jsonb (question_id -> answer mapping)
- score: numeric
- feedback: jsonb (evaluations array + percentage)
- completed_at: timestamptz
```

## Grading System

| Percentage | Grade | Color |
|------------|-------|-------|
| 90-100%    | A+    | Green |
| 80-89%     | A     | Green |
| 70-79%     | B     | Blue  |
| 60-69%     | C     | Yellow|
| 50-59%     | D     | Orange|
| 0-49%      | F     | Red   |

## Performance Messages

- **80%+**: "🎉 Excellent work! You have a strong understanding of the material. Keep it up!"
- **60-79%**: "👍 Good job! You're on the right track. Review the feedback below to improve further."
- **<60%**: "📚 Keep practicing! Review the concepts and try again. You're improving! 💪"

## Benefits for Students

### 1. Personalized Practice
- Tests are generated from YOUR study materials
- Focus on topics you're actually studying
- Difficulty matches your preparation level

### 2. Instant Feedback
- No waiting for teacher evaluation
- Detailed feedback on every answer
- Learn from mistakes immediately

### 3. Exam Preparation
- Simulates real exam conditions with timer
- Practice time management
- Build confidence before actual exams

### 4. Progress Tracking
- See improvement over multiple attempts
- Exam readiness score updates automatically
- Identify weak areas for focused study

### 5. Flexible Learning
- Take tests anytime, anywhere
- Choose test length based on available time
- Review results multiple times

## Tips for Best Results

### For Students:
1. **Upload Quality Materials**: Better study materials = better questions
2. **Start Easy**: Begin with easy tests to build confidence
3. **Time Management**: Practice completing tests within time limits
4. **Review Feedback**: Read AI feedback carefully to understand mistakes
5. **Retake Tests**: Generate multiple tests on same material for practice

### For Optimal Performance:
1. Ensure study materials are processed before generating tests
2. Choose appropriate difficulty level for your preparation stage
3. Take tests in a quiet environment without distractions
4. Read questions carefully before answering
5. Use the question navigator to review all questions before submitting

## Future Enhancements

Planned features for upcoming versions:
- [ ] Test history and analytics
- [ ] Comparison with previous attempts
- [ ] Subject-wise performance breakdown
- [ ] Timed practice mode (question-by-question timer)
- [ ] Bookmark difficult questions
- [ ] Share test results with friends
- [ ] Leaderboard for competitive practice
- [ ] Export results as PDF
- [ ] Voice-based answers (for oral exam practice)
- [ ] Image-based questions (diagrams, graphs)

## Troubleshooting

### "No questions available for this material"
- Ensure the study material has been processed
- Try a different difficulty level
- Upload more comprehensive study materials

### "Failed to generate test"
- Check internet connection
- Ensure you have processed study materials
- Try again after a few moments

### "Failed to submit test"
- Check internet connection
- Ensure all answers are saved
- Try submitting again

### Timer not working
- Refresh the page
- Check browser permissions
- Ensure JavaScript is enabled

## API Integration

The mock test system uses:
- **Gemini 2.0 Flash**: For AI evaluation
- **Supabase Database**: For storing tests and results
- **Edge Functions**: For serverless processing

All API calls are authenticated and secure.

## Summary

The mock test system is a complete, production-ready feature that:
✅ Generates custom tests from study materials
✅ Provides timed test-taking experience
✅ Uses AI for intelligent evaluation
✅ Gives detailed feedback on every answer
✅ Tracks progress and updates exam readiness
✅ Helps students prepare effectively for exams

Students can now practice unlimited tests, get instant feedback, and improve their exam performance systematically!
