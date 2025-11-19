import React, { useState, useEffect, useRef, memo, useMemo } from 'react';
import { Chat, Part } from "@google/genai";
import { ErrorMessage } from './ErrorMessage';
import { fileToGenerativePart } from '../services/geminiService';
import markdownit from 'markdown-it';
import mdKatex from '@iktakahiro/markdown-it-katex';


interface Message {
    id: string;
    role: 'user' | 'model';
    text: string;
    filePreview?: string;
}

export interface JuliaChatProps {
    onClose: () => void;
    chatSession: Chat | null;
    messages: Message[];
    setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
    isLoading: boolean;
    setIsLoading: React.Dispatch<React.SetStateAction<boolean>>;
    error: string | null;
    setError: React.Dispatch<React.SetStateAction<string | null>>;
}


const JuliaAvatar: React.FC = () => (
    <div className="w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center bg-gradient-to-br from-emerald-400 to-sky-500 mr-3">
        <span className="text-white font-bold text-xl">J</span>
    </div>
);

const UserAvatar: React.FC = () => (
    <div className="w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center bg-gradient-to-br from-violet-500 to-fuchsia-500 ml-3">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
        </svg>
    </div>
);

const MessageContentRenderer: React.FC<{ text: string }> = memo(({ text }) => {
    const md = useMemo(() => {
        return markdownit({ html: true }).use(mdKatex);
    }, []);

    const renderedHtml = useMemo(() => {
        // The markdown-it library will handle both markdown (like **bold**) 
        // and KaTeX blocks ($...$ or $$...$$) correctly.
        return md.render(text);
    }, [text, md]);

    return <div dangerouslySetInnerHTML={{ __html: renderedHtml }} className="whitespace-pre-wrap" />;
});


const GraphRenderer: React.FC<{ plotData: any }> = memo(({ plotData }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const { data, options } = plotData;

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || !data) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const width = canvas.width;
        const height = canvas.height;
        const padding = 40;

        // eslint-disable-next-line no-new-func
        const func = new Function('x', `return ${data.expression}`);
        const [xMin, xMax] = data.domain;

        let yMin = Infinity, yMax = -Infinity;
        const points = [];
        for (let i = 0; i <= width; i++) {
            const x = xMin + (xMax - xMin) * (i / width);
            const y = func(x);
            if (isFinite(y)) {
                if (y < yMin) yMin = y;
                if (y > yMax) yMax = y;
                points.push({x, y});
            }
        }
        if (yMin === yMax) {
            yMin -= 1;
            yMax += 1;
        }

        const scaleX = (width - 2 * padding) / (xMax - xMin);
        const scaleY = (height - 2 * padding) / (yMax - yMin);

        const toCanvasX = (x: number) => padding + (x - xMin) * scaleX;
        const toCanvasY = (y: number) => height - padding - (y - yMin) * scaleY;

        ctx.clearRect(0, 0, width, height);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '12px Manrope';

        // Draw axes
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1;
        ctx.beginPath();
        // X-axis
        ctx.moveTo(padding, toCanvasY(0));
        ctx.lineTo(width - padding, toCanvasY(0));
        // Y-axis
        ctx.moveTo(toCanvasX(0), padding);
        ctx.lineTo(toCanvasX(0), height - padding);
        ctx.stroke();

        // Draw labels
        ctx.textAlign = 'center';
        ctx.fillText(options.title || 'Gráfico', width / 2, padding / 2);
        ctx.fillText(options.xLabel || 'x', width / 2, height - 5);
        ctx.textAlign = 'right';
        ctx.fillText(options.yLabel || 'y', padding - 5, height - padding / 2);
        
        // Draw ticks
        for(let i = 0; i <= 10; i++) {
            const val = xMin + i * (xMax - xMin) / 10;
            ctx.fillText(val.toFixed(1), toCanvasX(val), toCanvasY(0) + 15);
        }
        for(let i = 0; i <= 10; i++) {
            const val = yMin + i * (yMax - yMin) / 10;
            ctx.fillText(val.toFixed(1), toCanvasX(0) - 10, toCanvasY(val)+3);
        }

        // Draw function
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        points.forEach((p, i) => {
            if(i === 0) ctx.moveTo(toCanvasX(p.x), toCanvasY(p.y));
            else ctx.lineTo(toCanvasX(p.x), toCanvasY(p.y));
        });
        ctx.stroke();

    }, [data, options]);

    return <canvas ref={canvasRef} width="400" height="300" className="bg-slate-800 rounded-lg"></canvas>;
});

export const JuliaChat: React.FC<JuliaChatProps> = ({ 
    onClose,
    chatSession,
    messages,
    setMessages,
    isLoading,
    setIsLoading,
    error,
    setError
}) => {
    const [userInput, setUserInput] = useState('');
    const [attachedFile, setAttachedFile] = useState<File | null>(null);
    const [filePreview, setFilePreview] = useState<string | null>(null);
    
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
        }
    }, [userInput]);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setAttachedFile(file);
            if (file.type.startsWith('image/')) {
                const reader = new FileReader();
                reader.onloadend = () => setFilePreview(reader.result as string);
                reader.readAsDataURL(file);
            } else {
                 setFilePreview('pdf');
            }
        }
    };
    
    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if ((!userInput.trim() && !attachedFile) || isLoading || !chatSession) return;

        const userText = userInput.trim();
        const userMessage: Message = { id: `user-${Date.now()}`, role: 'user', text: userText, filePreview: filePreview || undefined };
        setMessages(prev => [...prev, userMessage]);
        
        setUserInput('');
        setAttachedFile(null);
        setFilePreview(null);
        setIsLoading(true);
        setError(null);

        try {
            const messageParts: Part[] = [{ text: userText }];
            if (attachedFile) {
                const filePart = await fileToGenerativePart(attachedFile);
                messageParts.push(filePart);
            }
            
            const stream = await chatSession.sendMessageStream({ message: messageParts });
            
            const modelMessageId = `model-${Date.now()}`;
            setMessages(prev => [...prev, { id: modelMessageId, role: 'model', text: '' }]);
            
            let fullResponse = '';
            for await (const chunk of stream) {
                fullResponse += chunk.text;
                setMessages(prev => prev.map(msg => 
                    msg.id === modelMessageId ? { ...msg, text: fullResponse } : msg
                ));
            }
        } catch (err: any) {
            console.error("Error en el chat:", err);
            setError(err.message || 'Ocurrió un error al contactar a la IA.');
        } finally {
            setIsLoading(false);
        }
    };
    
    return (
        <>
            <header className="flex items-center justify-between p-4 border-b border-slate-700/50 flex-shrink-0">
                <div className="flex items-center">
                    <JuliaAvatar />
                    <div>
                        <h1 className="text-xl font-bold text-emerald-300">Julia, tu Asistente IA</h1>
                        <p className="text-sm text-slate-400">Compañera de estudio personal</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-2 rounded-full hover:bg-slate-700/50 text-slate-400">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                </button>
            </header>

            <main className="flex-1 overflow-y-auto p-4 space-y-6">
                {messages.map((msg) => {
                    let plotData = null;
                    try {
                        if (msg.text.trim().startsWith('{')) {
                            const parsed = JSON.parse(msg.text);
                            if (parsed.type === 'plot') {
                                plotData = parsed;
                            }
                        }
                    } catch (e) { /* Not a JSON object */ }
                    
                    return (
                        <div key={msg.id} className={`flex items-start gap-2.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            {msg.role === 'model' && <JuliaAvatar />}
                            <div className={`p-4 rounded-2xl max-w-lg text-slate-100 ${msg.role === 'user' ? 'bg-indigo-600/80 rounded-br-none' : 'bg-slate-700/80 rounded-bl-none'}`}>
                                {msg.filePreview && (
                                    <div className="mb-2">
                                        {msg.filePreview === 'pdf' ? (
                                            <div className="p-2 bg-slate-800 rounded-lg flex items-center gap-2">
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-7 4h7m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                                                <span className="text-sm">PDF adjunto</span>
                                            </div>
                                        ) : (
                                            <img src={msg.filePreview} alt="Archivo adjunto" className="max-w-xs rounded-lg" />
                                        )}
                                    </div>
                                )}

                                {plotData ? <GraphRenderer plotData={plotData} /> : <MessageContentRenderer text={msg.text} />}
                                
                                {isLoading && msg.id === messages[messages.length - 1].id && <div className="inline-block w-2 h-2 ml-2 bg-slate-400 rounded-full animate-pulse"></div>}
                            </div>
                            {msg.role === 'user' && <UserAvatar />}
                        </div>
                    )
                })}
                <div ref={messagesEndRef} />
            </main>

            <footer className="p-4 mt-auto flex-shrink-0">
                {error && <div className="mb-2"><ErrorMessage message={error} /></div>}
                <form onSubmit={handleSendMessage} className="flex items-end gap-2 py-1.5 px-3 rounded-full bg-slate-800/80 border border-slate-700/80 focus-within:ring-2 focus-within:ring-emerald-500 transition-all">
                    <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/png, image/jpeg, application/pdf" />
                    <button type="button" onClick={() => fileInputRef.current?.click()} className="p-2.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-700 transition-colors flex-shrink-0" aria-label="Adjuntar archivo">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>
                    </button>
                    <div className="flex-1 flex flex-col">
                        {filePreview && (
                            <div className="p-2 mb-2 bg-slate-700/50 rounded-lg flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    {filePreview === 'pdf' ? (
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-7 4h7m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                                    ) : (
                                        <img src={filePreview} className="h-8 w-8 object-cover rounded" alt="Vista previa"/>
                                    )}
                                    <span className="text-sm text-slate-300 truncate max-w-xs">{attachedFile?.name}</span>
                                </div>
                                <button type="button" onClick={() => { setAttachedFile(null); setFilePreview(null); }} className="p-1 rounded-full hover:bg-slate-600">&times;</button>
                            </div>
                        )}
                        <textarea
                            ref={textareaRef}
                            value={userInput}
                            onChange={(e) => setUserInput(e.target.value)}
                            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(e); }}}
                            placeholder="Escribí tu pregunta acá..."
                            className="w-full bg-transparent border-none focus:outline-none focus:ring-0 resize-none text-slate-200 placeholder-slate-500 max-h-48 py-2"
                            rows={1}
                            disabled={isLoading}
                            aria-label="Entrada de mensaje"
                        />
                    </div>
                    <button type="submit" className="btn btn-primary rounded-full p-3 disabled:opacity-50 self-end flex-shrink-0" disabled={isLoading || (!userInput.trim() && !attachedFile)}>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
                    </button>
                </form>
            </footer>
        </>
    );
};