import React, { useEffect, useRef } from 'react';
import { ApiDesign, Part, SESSION_STORAGE_KEYS, UiBattle } from '../types';
import { Explosion } from '../drawing';
import { Laser, Spaceship } from './drawing';
import { useNavigate } from "react-router-dom";

interface BattleEvent {
    event_type: string;
    message?: string;
    event_data?: any;
    bots?: Part[];
    oppenent_design?: ApiDesign;
}

// TODO: Further refactor this after simple extraction from Main
export function useBattleSimulator(
    ship1Ref,
    ship2Ref,
    isReplay,
    replayBattleId,
    slotToOpenInDesigner,
    canvasRef,
    containerRef,
    setMessages,
    setAllMessages,
    setBattleResult,
    screenWidthAboveThreshold,
) {
    const navigate = useNavigate();

    const explosionsRef = useRef<Explosion[]>([]);
    const starsRef = useRef<{x: number, y: number, size: number, opacity: number}[]>([]);

    useEffect(() => {
        const ship1 = ship1Ref.current;
        const ship2 = ship2Ref.current;

        let tryDesign: ApiDesign = null;

        if (isReplay) {
            const replayBattleStr = sessionStorage.getItem(SESSION_STORAGE_KEYS.replayBattle);
            if (!replayBattleStr) {
                alert('No replay battle found!');
                navigate('/battle-list');
                return;
            }

            const replayBattle: UiBattle = JSON.parse(replayBattleStr);
            replayBattleId.current = replayBattle.id.toString();
            ship1.id = replayBattle.userDesignId;
            ship2.id = replayBattle.opponentDesignId;
            ship1.name = replayBattle.userBotName
            ship2.name = replayBattle.opponentBotName;
            ship1.color = replayBattle.userColor || ship1.color;
            ship2.color = replayBattle.opponentColor || ship2.color;
        } else {
            const serializedTryDesign = sessionStorage.getItem(SESSION_STORAGE_KEYS.tryBattleDesign);
            if (!serializedTryDesign) {
                alert('Please select designs to try first!');
                navigate('/');
                return;
            }

            tryDesign = JSON.parse(serializedTryDesign);
            ship1.id = tryDesign.id;
            ship1.name = tryDesign.name;
            ship1.color = tryDesign.color;
            slotToOpenInDesigner.current = tryDesign.slot;
        }

        const resize = () => {
            if (canvasRef.current && containerRef.current) {
                canvasRef.current.width = containerRef.current.clientWidth;
                canvasRef.current.height = containerRef.current.clientHeight;
                ship2.x = canvasRef.current.width - 100;

                starsRef.current = [];
                for (let i = 0; i < 200; i++) {
                    starsRef.current.push({
                        x: Math.random() * canvasRef.current.width,
                        y: Math.random() * canvasRef.current.height,
                        size: Math.random() * 2,
                        opacity: Math.random()
                    });
                }
            }
        };

        window.addEventListener('resize', resize);
        resize();

        let animationFrameId: number;
        const animate = () => {
            const canvas = canvasRef.current;
            const ctx = canvas?.getContext('2d');
            if (!canvas || !ctx) return;

            ctx.fillStyle = '#0b0b1d';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            ctx.fillStyle = '#fff';
            starsRef.current.forEach(star => {
                ctx.globalAlpha = star.opacity;
                ctx.beginPath();
                ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
                ctx.fill();
            });
            ctx.globalAlpha = 1.0;

            ship1.update(canvas.height);
            ship2.update(canvas.height);

            // Collision checks
            const checkCollision = (ship: Spaceship, lasers: Laser[]) => {
                const shipBox = { left: ship.x - 30, right: ship.x + 30, top: ship.y - 40, bottom: ship.y + 40 };
                for (let i = lasers.length - 1; i >= 0; i--) {
                    const laser = lasers[i];
                    const lb = laser.getHitbox();
                    if (lb.right > shipBox.left && lb.left < shipBox.right && lb.bottom > shipBox.top && lb.top < shipBox.bottom) {
                        const laserHorizontalShift = laser.vx > 0 ? laser.length : -laser.length;
                        explosionsRef.current.push(new Explosion(laser.x + laserHorizontalShift, laser.y, laser.color));
                        lasers.splice(i, 1);
                    }
                }
            };
            checkCollision(ship1, ship2.lasers);
            checkCollision(ship2, ship1.lasers);

            ship1.draw(ctx);
            ship2.draw(ctx);
            ship1.lasers.forEach(l => l.draw(ctx));
            ship2.lasers.forEach(l => l.draw(ctx));

            for (let i = explosionsRef.current.length - 1; i >= 0; i--) {
                explosionsRef.current[i].update();
                explosionsRef.current[i].draw(ctx);
                if (explosionsRef.current[i].isDone()) explosionsRef.current.splice(i, 1);
            }

            ship1.lasers = ship1.lasers.filter(l => !l.isOffScreen(canvas.width, canvas.height));
            ship2.lasers = ship2.lasers.filter(l => !l.isOffScreen(canvas.width, canvas.height));

            animationFrameId = requestAnimationFrame(animate);
        };
        animate();

        const getShipCssClassByName = (name: string) => {
            const shipColor = name === ship1Ref.current.name
                ? ship1Ref.current.color : (name === ship2Ref.current.name
                    ? ship2Ref.current.color : "#ffffff");
            const colorCssClass = shipColor.startsWith('#') ? `text-[${shipColor}]` : `text-${shipColor}-500`;
            return `${colorCssClass} font-bold`;
        }

        const abortController = new AbortController();
        const startBattle = async () => {
            try {
                const url = isReplay
                    ? `/api/v1/battles/${replayBattleId.current}/replay`
                    : '/api/v1/battles?simulated=true';
                const options = isReplay
                    ? { method: 'GET' }
                    : {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ user_design_id: tryDesign.id })
                    };
                options['signal'] = abortController.signal;

                const response = await fetch(url, options);

                const reader = response.body?.getReader();
                const decoder = new TextDecoder();
                let buffer = '';

                if (!reader) return;

                while (true) {
                    const { value, done } = await reader.read();
                    if (done) break;

                    buffer += decoder.decode(value, { stream: true });
                    const lines = buffer.split('\n');
                    buffer = lines.pop() || '';

                    for (const line of lines) {
                        if (line.startsWith('data: ')) {
                            const data: BattleEvent = JSON.parse(line.substring(6));
                            let renderedMessage = null;

                            if (data.event_type === 'shoot.missing' || data.event_type === 'shoot.hit') {
                                const isHit = data.event_type === 'shoot.hit';

                                if (ship1.name === data.event_data.shooter) ship1.shoot(ship2, isHit);
                                else if (ship2.name === data.event_data.shooter) ship2.shoot(ship1, isHit);

                                const shooterBotName = data.event_data.shooter;
                                const targetBotName = data.event_data.target;
                                const weaponName = data.event_data.weapon;
                                if (isHit) {
                                    if (typeof data.event_data.target_vitality_percentage === 'number') {
                                        if (ship1.name === targetBotName) {
                                            ship1.setVitality(data.event_data.target_vitality_percentage);
                                        } else if (ship2.name === targetBotName) {
                                            ship2.setVitality(data.event_data.target_vitality_percentage);
                                        }
                                    }
                                    if (typeof data.event_data.target_shield_ratio === 'number' && Number.isFinite(data.event_data.target_shield_ratio)) {
                                        if (ship1.name === targetBotName) {
                                            ship1.setShieldRatio(data.event_data.target_shield_ratio);
                                        } else if (ship2.name === targetBotName) {
                                            ship2.setShieldRatio(data.event_data.target_shield_ratio);
                                        }
                                    }

                                    renderedMessage = (<>
                                        <span>Bot </span>
                                        <span className={getShipCssClassByName(shooterBotName)}>{shooterBotName}</span>
                                        <span> HIT </span>
                                        <span className={getShipCssClassByName(targetBotName)}>{targetBotName}</span>
                                        <span> into 🛡️</span>
                                        <span className="text-[#2980b9] font-bold">{data.event_data.part_hit}</span>
                                        <span> using ⚔️</span>
                                        <span className="text-[#cda314] font-bold">{weaponName}</span>
                                        {data.event_data.splash_damage && <span> with splash damage 💥</span>}
                                        {data.event_data.damage_absorbed_by_shields && <span> all damage absorbed by shields 🌐</span>}
                                        {typeof data.event_data.target_vitality_percentage === 'number' && <span> Chance of survival {data.event_data.target_vitality_percentage.toFixed(2)}%</span>}
                                    </>);
                                } else {
                                    renderedMessage = (<>
                                        <span>Bot </span>
                                        <span className={getShipCssClassByName(shooterBotName)}>{shooterBotName}</span>
                                        <span> MISSED </span>
                                        <span className={getShipCssClassByName(targetBotName)}>{targetBotName}</span>
                                        <span> using ⚔️</span>
                                        <span className="text-[#cda314] font-bold">{weaponName}</span>
                                    </>);
                                }
                            } else if (data.event_type === 'bot.defeated') {
                                const defeatedName = data.event_data.defeated;
                                const defeatedShip = ship1.name === defeatedName ? ship1 : (ship2.name === defeatedName ? ship2 : null);
                                if (defeatedShip) {
                                    defeatedShip.showHealthBar = false;
                                    defeatedShip.isMoving = false;
                                    defeatedShip.setVitality(0);
                                    defeatedShip.setShieldRatio(0);
                                    for (let i = 0; i < 5; i++) {
                                        setTimeout(() => {
                                            explosionsRef.current.push(new Explosion(
                                                defeatedShip.x + (Math.random() - 0.5) * 40,
                                                defeatedShip.y + (Math.random() - 0.5) * 20,
                                                defeatedShip.color
                                            ));
                                        }, i * 400);
                                    }
                                }
                                const defeatedBotName = data.event_data.defeated;
                                renderedMessage = <>Bot <span className={getShipCssClassByName(defeatedBotName)}>{defeatedBotName}</span> was defeated</>;
                            } else if (data.event_type === 'battle.finished') {
                                ship1.showHealthBar = false;
                                ship2.showHealthBar = false;
                                ship1.isMoving = false;
                                ship2.isMoving = false;
                                ship1.setShieldRatio(0);
                                ship2.setShieldRatio(0);
                                if (data.event_data.is_tie) {
                                    renderedMessage = <>Battle finished ⌛ It's a tie</>;
                                } else {
                                    const winnerBotName = data.event_data.winner;
                                    renderedMessage = <>Battle finished ⌛ The winner is <span className={getShipCssClassByName(winnerBotName)}>{winnerBotName}</span></>;
                                }
                            } else if (data.event_type === 'battle.new_turn') {
                                if (!ship1.showHealthBar) ship1.showHealthBar = true;
                                if (!ship2.showHealthBar) ship2.showHealthBar = true;
                                const shieldRatios = data.event_data?.bot_shield_ratios;
                                if (shieldRatios && typeof shieldRatios === 'object' && !Array.isArray(shieldRatios)) {
                                    [ship1, ship2].forEach(ship => {
                                        if (Object.prototype.hasOwnProperty.call(shieldRatios, ship.name)) {
                                            const ratio = shieldRatios[ship.name];
                                            if (typeof ratio === 'number' && Number.isFinite(ratio)) {
                                                ship.setShieldRatio(ratio);
                                            }
                                        }
                                    });
                                }
                                renderedMessage = <>About to start turn <span className="text-[#cda314] font-bold">{data.event_data.current_turn}</span></>;
                            }

                            if (renderedMessage) {
                                setMessages(prev => [renderedMessage, ...prev].slice(0, 10));
                                setAllMessages(prev => [...prev, renderedMessage]);
                            }

                            if (data.bots && Array.isArray(data.bots)) {
                                data.bots.forEach((bot: ApiDesign) => {
                                    const side = ship1.id === bot.id ? 'left' : (ship2.id === bot.id ? 'right' : null);
                                    if (side) {
                                        sessionStorage.setItem(SESSION_STORAGE_KEYS.battleResultDesign_PREFIX + side, JSON.stringify(bot));
                                        setBattleResult(prev => ({ ...prev, [side]: true }));
                                    }
                                });
                            }

                            if (data.oppenent_design) {
                                ship2.id = data.oppenent_design.id;
                                ship2.name = data.oppenent_design.name;
                                ship2.color = data.oppenent_design.color;
                            }
                        }
                    }
                }
            } catch (e) {
                if (e.name !== 'AbortError') console.error(e);
            }
        };

        if (screenWidthAboveThreshold) startBattle();

        return () => {
            window.removeEventListener('resize', resize);
            cancelAnimationFrame(animationFrameId);
            abortController.abort();
        };
    }, []);
}
