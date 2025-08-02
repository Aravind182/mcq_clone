import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import questions from '../data/questions.json';

const circleSize = 100;
const strokeWidth = 8;
const radius = (circleSize - strokeWidth) / 2;
const circumference = 2 * Math.PI * radius;

function CircularStat({ label, value, max, color }) {
  const progress = value / max;
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <div className="flex flex-col items-center">
      <svg width={circleSize} height={circleSize}>
        <circle
          cx={circleSize / 2}
          cy={circleSize / 2}
          r={radius}
          stroke="#e5e7eb"
          strokeWidth={strokeWidth}
          fill="transparent"
        />
        <motion.circle
          cx={circleSize / 2}
          cy={circleSize / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="transparent"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 0.6 }}
        />
      </svg>
      <div className="text-center mt-2">
        <div className="font-semibold text-gray-700 text-sm">{label}</div>
        <div className="text-base font-bold text-gray-800">{value}/{max}</div>
      </div>
    </div>
  );
}

export default function QuizPage() {
  const [index, setIndex] = useState(() => parseInt(localStorage.getItem('quizIndex') || '0'));
  const [selected, setSelected] = useState(null);
  const [score, setScore] = useState(() => parseInt(localStorage.getItem('quizScore') || '0'));
  const [answeredCount, setAnsweredCount] = useState(() => parseInt(localStorage.getItem('quizAnsweredCount') || '0'));
  const [timeLeft, setTimeLeft] = useState(60);
  const [exitCount, setExitCount] = useState(() => parseInt(localStorage.getItem('exitCount') || '0'));
  const [warning, setWarning] = useState('');
  const [answers, setAnswers] = useState([]);
  const [startTime, setStartTime] = useState(Date.now());

  const total = questions.length;
  const remaining = total - answeredCount;
  const current = questions[index];

  useEffect(() => {
    localStorage.setItem('quizIndex', index.toString());
    localStorage.setItem('quizScore', score.toString());
    localStorage.setItem('quizAnsweredCount', answeredCount.toString());
    localStorage.setItem('exitCount', exitCount.toString());
  }, [index, score, answeredCount, exitCount]);

  useEffect(() => {
    enterFullScreen();
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setExitCount((prev) => {
          const updated = prev + 1;
          if (updated < 3) {
            setWarning(`⚠️ You exited fullscreen! (${3 - updated} tries left)`);
            setTimeout(() => setWarning(''), 4000);
            enterFullScreen();
          } else {
            setWarning('🚫 Exited 3 times. Submitting quiz...');
            setTimeout(() => handleSubmit(), 3000);
          }
          return updated;
        });
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          handleNext();
          return 60;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [index]);

  function enterFullScreen() {
    const el = document.documentElement;
    if (el.requestFullscreen) el.requestFullscreen();
  }

  function handleNext() {
    const endTime = Date.now();
    const timeSpent = Math.floor((endTime - startTime) / 1000);

    const answerData = {
      question: current.question,
      correctAnswer: current.correctAnswer,
      selectedAnswer: selected,
      isCorrect: selected === current.correctAnswer,
      topic: current.topic,
      timeSpent,
    };

    setAnswers((prev) => [...prev, answerData]);

    if (selected === current.correctAnswer) {
      setScore((prev) => prev + 1);
    }
    setAnsweredCount((prev) => prev + 1);
    setSelected(null);
    setTimeLeft(60);
    setStartTime(Date.now());

    if (index + 1 < total) {
      setIndex((prev) => prev + 1);
    } else {
      handleSubmit();
    }
  }

  function handleSubmit() {
    setIndex(total);
    localStorage.clear();
    if (document.fullscreenElement) document.exitFullscreen();
  }

  if (index >= total) {
    const topicStats = {};
    let totalTimeSpent = 0;

    answers.forEach((ans) => {
      totalTimeSpent += ans.timeSpent;
      if (!topicStats[ans.topic]) {
        topicStats[ans.topic] = { correct: 0, total: 0 };
      }
      topicStats[ans.topic].total++;
      if (ans.isCorrect) topicStats[ans.topic].correct++;
    });

    const chartData = Object.entries(topicStats).map(([topic, { correct, total }]) => ({
      name: topic,
      value: correct,
      total,
    }));

    const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6'];

    return (
      <div className="max-w-4xl mx-auto p-6 font-inter">
        <h2 className="text-3xl font-bold mb-6 text-center">🎉 Quiz Completed</h2>
        <p className="text-xl text-center mb-2">Total Score: {score} / {total}</p>
        <p className="text-md text-center mb-6">⏱ Total Time Spent: {totalTimeSpent} seconds</p>

        <div className="mb-10">
          <h3 className="text-xl font-semibold mb-4 text-center">📊 Topic-wise Performance</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
                label={({ name, value, total }) => `${name} (${value}/${total})`}
              >
                {chartData.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <h3 className="text-xl font-semibold mb-3">🧠 Question Review</h3>
        <div className="grid gap-4">
          {answers.map((ans, idx) => (
            <div key={idx} className="bg-white p-4 rounded-lg shadow">
              <p className="font-semibold">Q{idx + 1}: {ans.question}</p>
              <p className="text-sm text-gray-600">
                Answered: <span className={ans.isCorrect ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>{ans.selectedAnswer}</span> | Correct: {ans.correctAnswer} | Topic: {ans.topic} | Time Spent: {ans.timeSpent}s
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6 mt-8 font-inter flex flex-col md:flex-row gap-8">
      {/* Left: Question and options */}
      <motion.div
        className="md:w-2/3 bg-white p-6 rounded-lg shadow-md"
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        {warning && (
          <div className="mb-4 text-center text-red-600 font-semibold">{warning}</div>
        )}
        <h2 className="text-xl font-bold text-gray-800 mb-5">
          Q{index + 1}. {current.question}
        </h2>
        <div className="space-y-3">
          {current.choices.map((choice, idx) => (
            <button
              key={idx}
              onClick={() => setSelected(choice)}
              className={`w-full text-left p-3 rounded-md border transition ${
                selected === choice ? 'bg-blue-100 border-blue-500' : 'hover:bg-gray-100 border-gray-300'
              }`}
            >
              {choice}
            </button>
          ))}
        </div>
        <div className="mt-6 text-right">
          <button
            onClick={handleNext}
            className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded disabled:opacity-50"
            disabled={!selected}
          >
            Next
          </button>
        </div>
      </motion.div>

      {/* Right: Circular Stats */}
      <motion.div
        className="md:w-1/3 bg-white p-6 rounded-lg shadow-md flex flex-col items-center space-y-6"
        initial={{ x: 20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        <CircularStat label="Answered" value={answeredCount} max={total} color="#10b981" />
        <CircularStat label="Remaining" value={remaining} max={total} color="#f59e0b" />
        <CircularStat label="Time Left" value={timeLeft} max={60} color="#3b82f6" />
        <CircularStat label="Current Q" value={index + 1} max={total} color="#8b5cf6" />
      </motion.div>
    </div>
  );
}
