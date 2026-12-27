// Projects carousel. Each slide's text is in index.html, and each demo has its own file here.
// To add a project: add an <article class="pr slide"> to index.html, its tab name below, and its demo.
import { carousel } from '../sections/carousel.js';
import { initAutomations } from './automations.js';
import { initCloudMove } from './cloud-move.js';
import { initOfficeLayers } from './office-layers.js';
import { initRestyle } from './restyle.js';
import { initTickets } from './tickets.js';

export function initProjects() {
  carousel('pr', ['Support tools', 'Office move', 'Cloud ERP', 'Websites and design', 'Automations']);
  initTickets();
  initOfficeLayers();
  initCloudMove();
  initRestyle();
  initAutomations();
}
