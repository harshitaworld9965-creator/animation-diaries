import {useRef} from 'react';
import './InTension.css';

export default function InTension() {
    const canvasRef = useRef(null);

    return(
        <section className='in-tension'>
            <h1>In Tension.</h1>

            <canvas 
            ref={canvasRef}
            aria-label='Interactive fabric experiment'
            />

            <p>Press into the weave. Pull gently. Let go. </p>
        </section>
    );
}