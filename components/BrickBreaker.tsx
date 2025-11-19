

import React, { useRef, useEffect, useCallback, useState } from 'react';

const BrickBreaker: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isDemoMode, setIsDemoMode] = useState(true);

    const gameInstance = useRef({
        ball: { x: 0, y: 0, dx: 2, dy: -2, radius: 8 },
        paddle: { x: 0, width: 90, height: 12 },
        bricks: [] as { x: number, y: number, status: number, color: string }[],
        brickRowCount: 4,
        brickColumnCount: 6,
        brickWidth: 60,
        brickHeight: 20,
        brickPadding: 10,
        brickOffsetTop: 30,
        brickOffsetLeft: 30,
        score: 0,
        lives: 3,
        rightPressed: false,
        leftPressed: false,
        animationFrameId: 0,
    }).current;

    const resetBricks = () => {
        gameInstance.bricks = [];
        const colors = ["#f59e0b", "#34d399", "#a78bfa", "#7dd3fc"];
        for (let c = 0; c < gameInstance.brickColumnCount; c++) {
            for (let r = 0; r < gameInstance.brickRowCount; r++) {
                gameInstance.bricks.push({ x: 0, y: 0, status: 1, color: colors[r % colors.length] });
            }
        }
    };

    const resetGame = useCallback((canvas: HTMLCanvasElement) => {
        gameInstance.score = 0;
        gameInstance.lives = 3;
        gameInstance.ball.x = canvas.width / 2;
        gameInstance.ball.y = canvas.height - 30;
        gameInstance.ball.dx = 2.5;
        gameInstance.ball.dy = -2.5;
        gameInstance.paddle.x = (canvas.width - gameInstance.paddle.width) / 2;
        resetBricks();
    }, [gameInstance]);

    const drawBall = (ctx: CanvasRenderingContext2D) => {
        ctx.beginPath();
        ctx.arc(gameInstance.ball.x, gameInstance.ball.y, gameInstance.ball.radius, 0, Math.PI * 2);
        ctx.fillStyle = "#e2e8f0";
        ctx.fill();
        ctx.closePath();
    };

    const drawPaddle = (ctx: CanvasRenderingContext2D) => {
        ctx.beginPath();
        ctx.rect(gameInstance.paddle.x, ctx.canvas.height - gameInstance.paddle.height, gameInstance.paddle.width, gameInstance.paddle.height);
        ctx.fillStyle = "#38bdf8";
        ctx.fill();
        ctx.closePath();
    };

    const drawBricks = (ctx: CanvasRenderingContext2D) => {
        gameInstance.bricks.forEach((brick, index) => {
            if (brick.status === 1) {
                const c = Math.floor(index / gameInstance.brickRowCount);
                const r = index % gameInstance.brickRowCount;
                brick.x = (c * (gameInstance.brickWidth + gameInstance.brickPadding)) + gameInstance.brickOffsetLeft;
                brick.y = (r * (gameInstance.brickHeight + gameInstance.brickPadding)) + gameInstance.brickOffsetTop;
                ctx.beginPath();
                ctx.rect(brick.x, brick.y, gameInstance.brickWidth, gameInstance.brickHeight);
                ctx.fillStyle = brick.color;
                ctx.fill();
                ctx.closePath();
            }
        });
    };

    const drawUI = (ctx: CanvasRenderingContext2D) => {
        ctx.font = "16px sans-serif";
        ctx.fillStyle = "#7dd3fc";
        ctx.fillText(`Puntaje: ${gameInstance.score}`, 8, 20);
        ctx.fillText(`Vidas: ${gameInstance.lives}`, ctx.canvas.width - 65, 20);
    };
    
    const collisionDetection = useCallback(() => {
        gameInstance.bricks.forEach(brick => {
            if (brick.status === 1) {
                if (gameInstance.ball.x > brick.x && gameInstance.ball.x < brick.x + gameInstance.brickWidth && gameInstance.ball.y > brick.y && gameInstance.ball.y < brick.y + gameInstance.brickHeight) {
                    gameInstance.ball.dy = -gameInstance.ball.dy;
                    brick.status = 0;
                    gameInstance.score++;
                }
            }
        });
    }, [gameInstance]);

    const handleTakeControl = useCallback(() => {
        if (isDemoMode) {
            setIsDemoMode(false);
        }
    }, [isDemoMode]);

    const handleActivateDemo = () => {
        if (!isDemoMode) {
            setIsDemoMode(true);
        }
    };

    const draw = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        drawBricks(ctx);
        drawBall(ctx);
        drawPaddle(ctx);
        drawUI(ctx);
        collisionDetection();

        const activeBricks = gameInstance.bricks.filter(b => b.status === 1).length;
        if (gameInstance.bricks.length > 0 && activeBricks === 0) {
            gameInstance.ball.dx *= 1.1;
            gameInstance.ball.dy *= 1.1;
            resetBricks();
            gameInstance.ball.x = canvas.width / 2;
            gameInstance.ball.y = canvas.height - 30;
            gameInstance.paddle.x = (canvas.width - gameInstance.paddle.width) / 2;
        }

        if (gameInstance.ball.x + gameInstance.ball.dx > canvas.width - gameInstance.ball.radius || gameInstance.ball.x + gameInstance.ball.dx < gameInstance.ball.radius) {
            gameInstance.ball.dx = -gameInstance.ball.dx;
        }
        if (gameInstance.ball.y + gameInstance.ball.dy < gameInstance.ball.radius) {
            gameInstance.ball.dy = -gameInstance.ball.dy;
        } else if (gameInstance.ball.y + gameInstance.ball.dy > canvas.height - gameInstance.ball.radius) {
            if (gameInstance.ball.x > gameInstance.paddle.x && gameInstance.ball.x < gameInstance.paddle.x + gameInstance.paddle.width) {
                gameInstance.ball.dy = -gameInstance.ball.dy;
            } else {
                gameInstance.lives--;
                if (gameInstance.lives < 1) {
                    resetGame(canvas);
                } else {
                    gameInstance.ball.x = canvas.width / 2;
                    gameInstance.ball.y = canvas.height - 30;
                    gameInstance.paddle.x = (canvas.width - gameInstance.paddle.width) / 2;
                }
            }
        }

        if (isDemoMode) {
            const paddleCenter = gameInstance.paddle.x + gameInstance.paddle.width / 2;
            const distance = gameInstance.ball.x - paddleCenter;
            
            if (Math.abs(distance) > gameInstance.paddle.width * 0.1) {
                gameInstance.paddle.x += distance * 0.12; 
            }
    
            if (gameInstance.paddle.x < 0) gameInstance.paddle.x = 0;
            if (gameInstance.paddle.x + gameInstance.paddle.width > canvas.width) {
                gameInstance.paddle.x = canvas.width - gameInstance.paddle.width;
            }
        } else {
            if (gameInstance.rightPressed && gameInstance.paddle.x < canvas.width - gameInstance.paddle.width) {
                gameInstance.paddle.x += 7;
            } else if (gameInstance.leftPressed && gameInstance.paddle.x > 0) {
                gameInstance.paddle.x -= 7;
            }
        }

        gameInstance.ball.x += gameInstance.ball.dx;
        gameInstance.ball.y += gameInstance.ball.dy;

        gameInstance.animationFrameId = requestAnimationFrame(draw);

    }, [gameInstance, collisionDetection, resetGame, drawBricks, drawBall, drawPaddle, drawUI, isDemoMode]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        
        resetGame(canvas);
        gameInstance.animationFrameId = requestAnimationFrame(draw);

        const keyDownHandler = (e: KeyboardEvent) => {
            handleTakeControl();
            if (e.key === "Right" || e.key === "ArrowRight") gameInstance.rightPressed = true;
            else if (e.key === "Left" || e.key === "ArrowLeft") gameInstance.leftPressed = true;
        };
        const keyUpHandler = (e: KeyboardEvent) => {
            if (e.key === "Right" || e.key === "ArrowRight") gameInstance.rightPressed = false;
            else if (e.key === "Left" || e.key === "ArrowLeft") gameInstance.leftPressed = false;
        };
        const mouseMoveHandler = (e: MouseEvent) => {
            handleTakeControl();
            if (!canvasRef.current || isDemoMode) return; // Don't move paddle if in demo mode
            const canvasBounds = canvasRef.current.getBoundingClientRect();
            const relativeX = e.clientX - canvasBounds.left;
            if (relativeX > 0 && relativeX < canvasBounds.width) {
                const newPaddleX = relativeX - gameInstance.paddle.width / 2;
                if(newPaddleX > 0 && newPaddleX < canvasBounds.width - gameInstance.paddle.width) {
                   gameInstance.paddle.x = newPaddleX;
                }
            }
        };

        document.addEventListener("keydown", keyDownHandler);
        document.addEventListener("keyup", keyUpHandler);
        canvas.addEventListener("mousemove", mouseMoveHandler);

        return () => {
            cancelAnimationFrame(gameInstance.animationFrameId);
            document.removeEventListener("keydown", keyDownHandler);
            document.removeEventListener("keyup", keyUpHandler);
            canvas.removeEventListener("mousemove", mouseMoveHandler);
        };
    }, [draw, resetGame, gameInstance, handleTakeControl, isDemoMode]);

    return (
       <div className="relative w-full aspect-[480/320]">
            <canvas 
                ref={canvasRef} 
                width={480} 
                height={320} 
                className={`w-full h-full bg-slate-900/50 rounded-2xl border border-slate-700 shadow-lg transition-all duration-300 ${isDemoMode ? 'blur-sm' : ''}`}
            />
            {isDemoMode && (
                <div 
                    className="absolute inset-0 flex items-center justify-center cursor-pointer"
                    onClick={handleTakeControl}
                >
                     <button
                        className="bg-sky-500/80 hover:bg-sky-500 text-white font-bold py-3 px-8 rounded-full shadow-lg transition-all duration-300 ease-in-out focus:outline-none focus:ring-2 focus:ring-sky-400 focus:ring-opacity-75 text-lg"
                     >
                       ▶ Tomar Control
                    </button>
                </div>
            )}
            {!isDemoMode && (
                <div className="absolute bottom-2 left-1/2 -translate-x-1/2">
                    <button
                        onClick={handleActivateDemo}
                        className="bg-slate-700/60 hover:bg-slate-700/90 text-slate-300 font-semibold py-1.5 px-4 rounded-full text-xs transition-all"
                    >
                        🤖 Activar Piloto Automático
                    </button>
                </div>
            )}
       </div>
    );
};

export default React.memo(BrickBreaker);
