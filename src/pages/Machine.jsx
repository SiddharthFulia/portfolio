// /machine: the graphics card that does the heavy work of this site, drawn from
// code. One canvas stands still behind the page; the story in front of it is
// plain text. Scene and camera script: components/effects/machine.
import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightOutlined, SoundOutlined } from '@ant-design/icons';
import { Button, WorkerPanel, WorkerPulse } from '../components/ui';
import Callouts from '../components/effects/machine/Callouts';
import HoldButton, { drawRing } from '../components/effects/machine/HoldButton';
import Outlines from '../components/effects/machine/Outlines';
import { HeroStill, Still } from '../components/effects/machine/Still';
import { useMachine } from '../components/effects/machine/useMachine';
import { AI_TOOLS } from '../data/aiStudios';
import { routeAt } from '../data/routes';
import '../components/effects/machine/machine.css';

const JOB = [
  ['You press a button', 'The site puts your order into a queue on its server. Your browser never talks to my PC.'],
  ['The PC asks for work', 'It looks into the queue on its own and takes the next job. Nothing can call it from outside. When it is switched off, the job waits and nothing is lost.'],
  ['The card does the work', 'The model is loaded into its memory, and the chip starts to calculate. Big models take turns.'],
  ['The result comes back', 'It is saved on the PC first and kept there until the server has it. Then it lands on your page.'],
];

const tool = (id) => AI_TOOLS.find((t) => t.id === id);
const HERE = ['reel', 'cinema', 'realism', 'mimic', 'chroma', 'tempo', 'volume', 'chamber', 'sentinel'].map(tool);

const BUILD = [
  ['Shapes that melt', 'Every part starts as a few flat shapes. Where two of them meet, they flow into each other. The outline is traced and gets its thickness and a fine polished edge, all in millimetres.'],
  ['A photo studio', 'One big soft light at the side and two narrow ones, amber and pink. The metal has nothing else to mirror. Your pointer turns the lights and never the card.'],
  ['One clock', 'Fans, light and sound read the same clock. Slow motion is that clock at one twelfth of its speed.'],
  ['Kind to your device', 'When drawing takes too long, it uses fewer pixels first, then drops the shadows and the glow. If that is not enough, or you prefer less motion, you see pictures of the same card.'],
];

const readSound = () => { try { return localStorage.getItem('machine-sound') !== 'off'; } catch { return true; } };

const Title = ({ children, accent, className = '' }) => (
  <h2 className={`text-h2 text-ink-1 ${className}`}>{children} <span className='serif-accent text-grad'>{accent}</span></h2>
);

export default function Machine() {
  const story = useRef(null), canvas = useRef(null), labels = useRef(null), ringEl = useRef(null);
  const ring = useCallback((share) => drawRing(ringEl.current, share), []);
  const [soundOn, setSoundOn] = useState(readSound);
  const [blueprint, setBlueprint] = useState(false);
  const { theme, still, triangles, on, press, toggle, drawing } = useMachine({ story, canvas, ring, labels, soundOn });

  const switchSound = () => {
    setSoundOn(!soundOn);
    try { localStorage.setItem('machine-sound', soundOn ? 'off' : 'on'); } catch { /* private window */ }
  };
  const switchBlueprint = () => { setBlueprint(!blueprint); drawing(!blueprint); };

  return (
    <div className='mc' data-still={still || undefined} data-ready={triangles ? '' : undefined} data-blueprint={blueprint || undefined}>
      <div ref={story} className='mc-story'>
        {!still && <><canvas ref={canvas} className='mc-canvas' aria-hidden /><div className='mc-veil' aria-hidden /></>}

        <section data-scene='hero' className='mc-hero'>
          <HeroStill lit={still && on} />
          <div className='mc-wrap'>
            <div className='mc-words'>
              <h1 className='text-h1 text-ink-1'>The machine <span className='serif-accent text-grad'>behind this site</span></h1>
              <p className='mc-lead'>
                When you ask for a video, a picture or a 3D model here, a graphics card on my desk can do the work: an RTX 5090.
                This is my drawing of such a card, made completely from code.
              </p>
              <div className='mc-actions'>
                <HoldButton ref={ringEl} on={on} still={still} onHold={press} onToggle={toggle} />
                {!still && (
                  <Button variant='subtle' className='mc-sound' icon={<SoundOutlined />} aria-pressed={soundOn} onClick={switchSound}>
                    Sound {soundOn ? 'on' : 'off'}
                  </Button>
                )}
              </div>
              <WorkerPulse pill />
            </div>
          </div>
        </section>

        <section data-scene='close' className='mc-scene mc-close'>
          <div className='mc-pin'>
            <div className='mc-wrap'>
              <div className='mc-words'>
                <Title accent='slow motion'>A close look in</Title>
                <p className='mc-lead'>
                  Three fans with eleven bent blades each. Neighbours turn against each other, so between them the air moves one way.
                  Time runs at one twelfth here: the blades, the light and the sound.
                </p>
              </div>
              {still && <Still name='close' alt='Two fans from close up: brushed metal hubs, dark curved blades and a line of light around them.' />}
            </div>
          </div>
        </section>

        <section data-scene='apart' className='mc-scene mc-apart'>
          <div className='mc-pin'>
            <div className='mc-wrap mc-apart__head'>
              <Title accent='piece by piece'>Taken apart,</Title>
              <Button variant='secondary' className='mc-blueprint' aria-pressed={blueprint} onClick={switchBlueprint}>
                {blueprint ? 'Show the metal' : 'Show the drawing'}
              </Button>
            </div>
            {still && <Still name={blueprint ? `blueprint-${theme}` : 'apart'} alt='All parts of the card lifted off each other, from the shroud at the top to the backplate at the bottom.' />}
            <Callouts ref={labels} />
          </div>
        </section>

        <section data-scene='job' className='mc-scene mc-job'>
          <div className='mc-wrap'>
            <Title accent='a job'>The way of</Title>
            {still && <Still name='chip' alt='The chip on the circuit board, with glowing copper lines leading to it.' />}
            <ol>
              {JOB.map(([name, text]) => (
                <li key={name}>
                  <div className='mc-words'>
                    <h3 className='text-h3 text-ink-1'>{name}</h3>
                    <p className='mc-lead'>{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section data-scene='whole' className='mc-scene mc-whole'>
          <div className='mc-wrap'>
            <div className='mc-words'>
              <Title accent='right now?'>Is it on</Title>
              <WorkerPanel
                center
                online='Jobs for the card start at once, or as soon as the one before is done.'
                working='It is busy with a job. The next one waits in the queue.'
                offline='The PC is switched off. You can still send a job: it waits and starts when the PC is back.'
              />
            </div>
          </div>
        </section>
      </div>

      <div className='mc-after'>
        <div className='mc-wrap'>
          <section>
            <Title accent='for you'>What it does</Title>
            <ul className='mc-tools'>
              {HERE.map((t) => (
                <li key={t.id}>
                  <Link to={t.path} style={{ '--h': t.studio.hue }}>
                    <b>{t.name}</b>
                    <span>{t.blurb}</span>
                    <ArrowRightOutlined aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
            <p className='mc-note'>
              The same PC also saves the videos you ask for in <Link to='/yt-dl'>{routeAt('/yt-dl').title}</Link>.
            </p>
          </section>

          <section>
            <Title accent='elsewhere'>What runs</Title>
            <ul className='mc-elsewhere'>
              <li><Link to={tool('oracle').path}>Oracle</Link> and the <Link to={tool('summarizer').path}>Summarizer</Link> use language models in the cloud.</li>
              <li><Link to={tool('reel').path}>Reel</Link> can also use ZSky, a rented card in the cloud. Studio Turbo and Studio Max are the two settings that use mine.</li>
              <li><Link to={tool('splat').path}>Splat</Link> draws its 3D scans on your own device, as this page does.</li>
            </ul>
          </section>

          <section>
            <Title accent='drawn'>How this card is</Title>
            <Outlines />
            <dl className='mc-build'>
              {BUILD.map(([name, text]) => <div key={name}><dt className='text-h3'>{name}</dt><dd>{text}</dd></div>)}
            </dl>
            <p className='mc-note'>
              No 3D models and no video files. The proportions are my own, and it is no copy of a real product.
              {triangles > 0 && ` The one on your screen has ${triangles.toLocaleString('en')} triangles.`}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
