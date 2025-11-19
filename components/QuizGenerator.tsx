
import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { ErrorMessage } from './ErrorMessage';
import { generateQuestionSolutionFromGemini, generateHintFromGemini, QuizQuestion, suggestQuizConfigurationFromGemini } from '../services/geminiService';
import confetti from 'canvas-confetti';
import { GeneratorInput } from './GeneratorInput';
import { LoadingSpinner } from './LoadingSpinner';
import { DocumentType } from '../App';

interface QuizGeneratorProps {
    onBack: () => void;
    onStartGeneration: (type: DocumentType, payload: any) => void;
}

type Difficulty = 'Fácil' | 'Intermedio' | 'Difícil';
type CountMode = 'perTopic' | 'total';

const TopicScroller: React.FC<{
    topics: string[];
    activeTopic: string;
    onSelectTopic: (topic: string) => void;
}> = ({ topics, activeTopic, onSelectTopic }) => {
    const scrollerRef = useRef<HTMLDivElement>(null);
    const activeItemRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (activeItemRef.current) {
            activeItemRef.current.scrollIntoView({
                behavior: 'smooth',
                inline: 'center',
                block: 'nearest',
            });
        }
    }, [activeTopic]);

    return (
        <div className="w-full relative py-2">
            <div className="absolute top-0 left-0 h-full w-16 bg-gradient-to-r from-slate-800 to-transparent z-10 pointer-events-none" />
            <div className="absolute top-0 right-0 h-full w-16 bg-gradient-to-l from-slate-800 to-transparent z-10 pointer-events-none" />

            <div
                ref={scrollerRef}
                className="flex items-center gap-x-3 sm:gap-x-4 overflow-x-auto px-8 topic-scroller"
            >
                <style>{`.topic-scroller::-webkit-scrollbar { display: none; } .topic-scroller { scrollbar-width: none; -ms-overflow-style: none; }`}</style>
                {topics.map(topic => {
                    const isActive = topic === activeTopic;
                    return (
                        <button
                            key={topic}
                            ref={isActive ? activeItemRef : null}
                            onClick={() => onSelectTopic(topic)}
                            className={`px-4 py-2 sm:px-6 sm:py-3 rounded-full flex-shrink-0 transition-all duration-300 ease-in-out transform border-2 ${isActive
                                    ? 'bg-teal-500/90 text-white font-bold scale-105 shadow-lg border-teal-400'
                                    : 'bg-slate-700/50 text-slate-300 hover:bg-slate-600/70 border-transparent'
                                }`}
                        >
                            {topic === 'all' ? 'Todos los Temas' : topic}
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

// FIX: Export QuizPlayer directly so it can be imported and used in other components.
export const QuizPlayer: React.FC<{ quizData: QuizQuestion[] }> = ({ quizData }) => {
    const [quiz] = useState<QuizQuestion[]>(quizData);
    const quizTopics = useMemo(() => [...new Set(quiz.map(q => q.topic))], [quiz]);
    const allQuizTopics = useMemo(() => ['all', ...quizTopics], [quizTopics]);

    const [activeTopicFilter, setActiveTopicFilter] = useState<string>('all');
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [selectedAnswers, setSelectedAnswers] = useState<Map<string, number>>(new Map());
    const [score, setScore] = useState(0);
    const [isShowingSolution, setIsShowingSolution] = useState(false);
    const [solutions, setSolutions] = useState<Map<string, string>>(new Map());
    const [isSolutionLoading, setIsSolutionLoading] = useState(false);
    const [hints, setHints] = useState<Map<string, string[]>>(new Map());
    const [isHintLoading, setIsHintLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const filteredQuestions = useMemo(() => {
        if (activeTopicFilter === 'all') return quiz;
        return quiz.filter(q => q.topic === activeTopicFilter);
    }, [quiz, activeTopicFilter]);

    const currentQuestion = useMemo(() => {
        return filteredQuestions[currentQuestionIndex] || null;
    }, [filteredQuestions, currentQuestionIndex]);

    const isAnswered = useMemo(() => {
        return currentQuestion ? selectedAnswers.has(currentQuestion.questionText) : false;
    }, [currentQuestion, selectedAnswers]);

    const handleAnswerSelect = (answerIndex: number) => {
        if (isAnswered || !currentQuestion) return;
        setSelectedAnswers(prev => new Map(prev.set(currentQuestion.questionText, answerIndex)));
        if (answerIndex === currentQuestion.correctAnswerIndex) {
            setScore(prev => prev + 1);
            confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 }, colors: ['#5eead4', '#2dd4bf', '#0d9488', '#0f766e'] });
        }
    };

    const handleHintRequest = async () => {
        if (!currentQuestion || isHintLoading) return;
        setIsHintLoading(true);
        const questionKey = currentQuestion.questionText;
        const existingHints = hints.get(questionKey) || [];
        try {
            const newHint = await generateHintFromGemini(currentQuestion, existingHints);
            setHints(new Map(hints.set(questionKey, [...existingHints, newHint])));
        } catch (err: any) {
            setError(`No se pudo generar la pista: ${err.message || 'Error desconocido'}`);
        } finally {
            setIsHintLoading(false);
        }
    };

    const handleShowSolution = async () => {
        if (!currentQuestion || isSolutionLoading) return;
        const questionKey = currentQuestion.questionText;
        if (solutions.has(questionKey)) {
            setIsShowingSolution(true);
            return;
        }
        setIsSolutionLoading(true);
        try {
            const solutionHtml = await generateQuestionSolutionFromGemini(currentQuestion);
            setSolutions(prev => new Map(prev.set(questionKey, solutionHtml)));
            setIsShowingSolution(true);
        } catch (err: any) {
            setError(`No se pudo generar la resolución: ${err.message || 'Error desconocido'}`);
        } finally {
            setIsSolutionLoading(false);
        }
    };

    if (!currentQuestion) {
        return (
            <div className="w-full max-w-2xl p-8 text-center fade-in-up-anim">
                <h2 className="text-3xl font-bold text-teal-300 mb-4">¡Tema Completado!</h2>
                <p className="text-xl text-slate-200 mb-2">Puntuación final</p>
                <p className="text-6xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-teal-300 to-sky-400 mb-8">{score} / {quiz.length}</p>
                <button onClick={() => { setActiveTopicFilter('all'); setCurrentQuestionIndex(0); }} className="btn btn-secondary">Ver todos los temas</button>
            </div>
        );
    }

    const questionKey = currentQuestion.questionText;
    const questionHints = hints.get(questionKey) || [];
    const selectedOpt = selectedAnswers.get(questionKey);
    const currentSolution = solutions.get(questionKey);

    return (
        <div className="w-full max-w-5xl flex flex-col gap-6 fade-in-up-anim">
            <TopicScroller topics={allQuizTopics} activeTopic={activeTopicFilter} onSelectTopic={(t) => { setActiveTopicFilter(t); setCurrentQuestionIndex(0); setIsShowingSolution(false); }} />
            {error && <ErrorMessage message={error} />}
            <div className="w-full max-w-4xl mx-auto relative">
                <button onClick={() => { setCurrentQuestionIndex(p => p - 1); setIsShowingSolution(false); }} disabled={currentQuestionIndex === 0} className="absolute top-1/2 -translate-y-1/2 -left-4 sm:-left-16 p-3 rounded-full bg-slate-700/60 text-slate-300 hover:bg-slate-600 disabled:opacity-30 z-20" aria-label="Pregunta anterior"><svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg></button>
                <button onClick={() => { setCurrentQuestionIndex(p => p + 1); setIsShowingSolution(false); }} className="absolute top-1/2 -translate-y-1/2 -right-4 sm:-right-16 p-3 rounded-full bg-slate-700/60 text-slate-300 hover:bg-slate-600 z-20" aria-label="Siguiente pregunta"><svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg></button>

                <div className="quiz-card-container">
                    <div className={`quiz-card-inner ${isShowingSolution ? 'is-flipped' : ''}`}>
                        <div className="quiz-card-face">
                            <div className="w-full p-6 sm:p-8 flex flex-col bg-slate-800/50 rounded-2xl border border-slate-700">
                                <div className="flex-grow">
                                    <div className="text-center mb-6">
                                        <p className="text-sm font-bold uppercase tracking-wider text-teal-400 mb-2">{currentQuestion.topic}</p>
                                        <p className="text-sm font-semibold text-slate-400">Pregunta {currentQuestionIndex + 1} de {filteredQuestions.length}</p>
                                        <h2 className="text-xl sm:text-2xl font-bold text-slate-100 mt-2">{currentQuestion.questionText}</h2>
                                    </div>
                                    <div className="space-y-3 sm:space-y-4">
                                        {currentQuestion.options.map((option, index) => {
                                            const isCorrect = index === currentQuestion.correctAnswerIndex;
                                            const isSelected = index === selectedOpt;
                                            let optionClass = 'quiz-option';
                                            if (isAnswered) {
                                                optionClass += ' disabled';
                                                if (isCorrect) optionClass += ' correct bg-green-500/20 border-green-500 text-white';
                                                else if (isSelected) optionClass += ' incorrect bg-red-500/20 border-red-500 text-white';
                                                else optionClass += ' opacity-50';
                                            } else if (isSelected) {
                                                optionClass += ' bg-teal-500/20 border-teal-500 text-white';
                                            } else {
                                                optionClass += ' hover:bg-slate-700/50 text-slate-300';
                                            }
                                            return <button key={index} onClick={() => handleAnswerSelect(index)} disabled={isAnswered} className={`w-full text-left p-3 px-5 rounded-full border-2 border-slate-600 transition-all duration-200 ${optionClass}`}><span className="font-semibold">{option}</span></button>
                                        })}
                                    </div>
                                    {questionHints.length > 0 && (
                                        <div className="mt-4 p-4 bg-slate-800/50 rounded-lg space-y-2 max-h-32 overflow-y-auto">
                                            <h4 className="font-bold text-sm text-amber-300">Pistas:</h4>
                                            {questionHints.map((hint, i) => <p key={i} className="text-sm text-slate-300 italic pr-2">"{hint}"</p>)}
                                        </div>
                                    )}
                                </div>
                                <div className="mt-6 pt-6 border-t border-slate-700/60 flex flex-col sm:flex-row items-center justify-center gap-4">
                                    <button onClick={handleHintRequest} disabled={isHintLoading || isAnswered} className="btn btn-secondary">{isHintLoading ? <LoadingSpinner small /> : 'Pedir una Pista'}</button>
                                    {isAnswered && (
                                        <button onClick={handleShowSolution} disabled={isSolutionLoading} className="btn btn-primary">
                                            {isSolutionLoading ? <LoadingSpinner small /> : 'Ver Resolución'}
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="quiz-card-face quiz-card-back">
                            {currentSolution ? <div dangerouslySetInnerHTML={{ __html: currentSolution }} /> : <div className='flex justify-center items-center h-full'><LoadingSpinner /></div>}
                            <button onClick={() => setIsShowingSolution(false)} className="btn btn-secondary mt-auto mx-auto">&larr; Volver a la Pregunta</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};


export const QuizGenerator: React.FC<QuizGeneratorProps> = ({ onBack, onStartGeneration }) => {
    const [topics, setTopics] = useState<string>('');
    const [error, setError] = useState<string | null>(null);
    const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [userHasConfigured, setUserHasConfigured] = useState(false);
    const [isConfigPanelOpen, setIsConfigPanelOpen] = useState(false);

    // Quiz Options
    const [numberOfQuestions, setNumberOfQuestions] = useState(5);
    const [difficulty, setDifficulty] = useState<Difficulty>('Intermedio');
    const [countMode, setCountMode] = useState<CountMode>('perTopic');
    const [theoryPracticeBalance, setTheoryPracticeBalance] = useState(50);

    const handleAutoConfigure = useCallback(async () => {
        if (userHasConfigured || isAnalyzing) return;
        setIsAnalyzing(true);
        setError(null);
        try {
            const suggestion = await suggestQuizConfigurationFromGemini(topics, selectedFiles);
            if (!userHasConfigured) {
                setDifficulty(suggestion.difficulty);
                setNumberOfQuestions(suggestion.numberOfQuestions);
                setTheoryPracticeBalance(suggestion.theoryPracticeBalance);
            }
        } catch (err: any) {
            console.error("Auto-config failed silently:", err.message);
        } finally { setIsAnalyzing(false); }
    }, [topics, selectedFiles, isAnalyzing, userHasConfigured]);

    useEffect(() => {
        const hasContent = selectedFiles.length > 0 || topics.trim().length > 10;
        if (hasContent && !userHasConfigured) {
            const timer = setTimeout(() => { handleAutoConfigure(); }, 1000);
            return () => clearTimeout(timer);
        }
    }, [selectedFiles, topics, userHasConfigured, handleAutoConfigure]);

    const handleSubmit = async () => {
        if (!topics.trim() && selectedFiles.length === 0) {
            setError("Por favor, ingresá temas o subí un archivo para generar el quiz.");
            return;
        }
        setError(null);
        onStartGeneration('quiz', {
            topics,
            files: selectedFiles,
            options: { numberOfQuestions, difficulty, countMode, theoryPracticeBalance }
        });
        setTopics('');
        setSelectedFiles([]);
    };

    return (
        <div className="flex-grow flex flex-col items-center justify-center p-4">
            <div className="w-full max-w-xl glass-panel rounded-3xl p-6 sm:p-8 md:p-12 text-center">
                <h2 className="text-3xl font-bold mb-2 text-teal-300">Generador de Quizzes</h2>
                <p className="text-slate-400 mb-8 text-lg">Subí tus apuntes o escribí los temas para crear una autoevaluación. El quiz aparecerá en la barra lateral.</p>

                {error && <div className="mb-4"><ErrorMessage message={error} /></div>}

                <div className="space-y-6">
                    <GeneratorInput textValue={topics} onTextChange={setTopics} files={selectedFiles} onFilesChange={setSelectedFiles} placeholder="Ej: Biología Celular, Revolución Francesa, Álgebra Lineal..." colorClass="teal" onError={setError} />

                    <div className="w-full bg-slate-800/40 border border-slate-700/60 rounded-xl transition-all duration-300">
                        <button onClick={() => { setIsConfigPanelOpen(v => !v); setUserHasConfigured(true); }} className="w-full flex justify-between items-center p-4 text-left" aria-expanded={isConfigPanelOpen}>
                            <span className="flex items-center gap-3">{isAnalyzing && <LoadingSpinner small />}<span className="font-bold text-lg text-slate-200">Ajustar Configuración</span></span>
                            <svg className={`w-6 h-6 text-slate-400 transition-transform duration-300 ${isConfigPanelOpen ? 'rotate-180' : ''}`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                        </button>
                        {isConfigPanelOpen && (
                            <div className="p-4 border-t border-slate-700/60 space-y-5">
                                <ConfigPanelContent difficulty={difficulty} setDifficulty={setDifficulty} theoryPracticeBalance={theoryPracticeBalance} setTheoryPracticeBalance={setTheoryPracticeBalance} numberOfQuestions={numberOfQuestions} handleNumberChange={(n) => setNumberOfQuestions(p => Math.max(1, Math.min(20, p + n)))} countMode={countMode} setCountMode={setCountMode} />
                            </div>
                        )}
                    </div>

                    {(topics.trim() || selectedFiles.length > 0) &&
                        <div className="pt-2"><button onClick={handleSubmit} className="btn btn-primary w-full text-lg">Generar Quiz</button></div>
                    }
                </div>
                <div className="mt-8">
                    <button onClick={onBack} className="text-slate-400 hover:text-sky-300 transition-colors text-sm">&larr; Volver a la selección de técnicas</button>
                </div>
            </div>
        </div>
    );
};

const ConfigPanelContent: React.FC<{
    difficulty: Difficulty; setDifficulty: (d: Difficulty) => void; theoryPracticeBalance: number; setTheoryPracticeBalance: (n: number) => void;
    numberOfQuestions: number; handleNumberChange: (n: number) => void; countMode: CountMode; setCountMode: (m: CountMode) => void;
}> = ({ difficulty, setDifficulty, theoryPracticeBalance, setTheoryPracticeBalance, numberOfQuestions, handleNumberChange, countMode, setCountMode }) => (
    <>
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <label className="font-semibold text-slate-300 shrink-0">Dificultad</label>
            <div className="flex w-full sm:w-auto bg-slate-700/50 rounded-full p-1">
                {(['Fácil', 'Intermedio', 'Difícil'] as Difficulty[]).map(d => (
                    <button key={d} onClick={() => setDifficulty(d)} className={`flex-1 text-center px-3 py-1.5 rounded-full text-sm font-semibold transition-all ${difficulty === d ? 'bg-teal-500 text-white shadow-md' : 'text-slate-300 hover:bg-slate-700'}`}>{d}</button>
                ))}
            </div>
        </div>
        <hr className="border-slate-700/50" />
        <div className="flex flex-col items-center justify-between gap-3">
            <div className="w-full flex justify-between items-center mb-1"><label className="font-semibold text-slate-300">Balance</label><span className="font-bold text-white">{theoryPracticeBalance}% T / {100 - theoryPracticeBalance}% P</span></div>
            <div className="w-full flex items-center gap-3"><span className="text-sm text-slate-400">Práctico</span><input type="range" min="0" max="100" step="10" value={theoryPracticeBalance} onChange={(e) => setTheoryPracticeBalance(Number(e.target.value))} className="w-full range-slider-teal" /><span className="text-sm text-slate-400">Teórico</span></div>
        </div>
        <hr className="border-slate-700/50" />
        <div className="flex flex-col md:flex-row items-center justify-between gap-y-5 gap-x-8">
            <div className="flex items-center justify-between w-full"><label className="font-semibold text-slate-300 shrink-0">Nº Preguntas</label><div className="flex items-center bg-slate-700/50 rounded-full p-1"><button onClick={() => handleNumberChange(-1)} className="w-8 h-8 flex items-center justify-center text-slate-300 hover:bg-slate-700 rounded-full text-xl font-bold">-</button><span className="w-10 text-center text-white font-bold text-lg">{numberOfQuestions}</span><button onClick={() => handleNumberChange(1)} className="w-8 h-8 flex items-center justify-center text-slate-300 hover:bg-slate-700 rounded-full text-xl font-bold">+</button></div></div>
            <div className="flex items-center justify-between w-full"><label className="font-semibold text-slate-300 shrink-0">Conteo</label><div className="flex w-full sm:w-auto bg-slate-700/50 rounded-full p-1">{(['Por Tema', 'Total'] as const).map(d => (<button key={d} onClick={() => setCountMode(d === 'Por Tema' ? 'perTopic' : 'total')} className={`flex-1 text-center px-2 py-1.5 rounded-full text-sm font-semibold transition-all ${countMode === (d === 'Por Tema' ? 'perTopic' : 'total') ? 'bg-teal-500 text-white shadow-md' : 'text-slate-300 hover:bg-slate-700'}`}>{d}</button>))}</div></div>
        </div>
    </>
);
