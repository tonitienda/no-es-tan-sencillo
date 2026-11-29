import {makeProject} from '@motion-canvas/core';
import scene from './scene?scene';
import {episodeExporter} from '../../../production/src/exporter';
export default makeProject({scenes: [scene], audio: '/05-prometer-resultados/generated/soundtrack.wav', plugins: [episodeExporter]});
