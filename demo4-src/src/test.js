import {createBoat} from './boat.js'; window.boat=createBoat(document.querySelector('canvas'),{reduced:true}); boat.resize();
window.shot=i=>{boat.jump(i);boat.tick(.016);return JSON.stringify(boat.info())};
