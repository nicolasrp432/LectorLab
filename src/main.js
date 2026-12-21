/** Home: a scroll-led story. All chapters remain readable without animation. */
import { motion } from './common.js';
import './narrative.css';
import { setupCover } from './cover.js';
import { setupMethod } from './method.js';
import './first-practice.js';
import { setupAtlas } from './atlas.js';
import { setupVoyage } from './voyage.js';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
setupVoyage(motion);
setupAtlas(motion);
setupCover(motion);
setupMethod(motion);
document.fonts.ready.then(() => ScrollTrigger.refresh());
