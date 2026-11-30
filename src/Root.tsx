import React from 'react';
import {Composition} from 'remotion';
import {Soda, SODA_END} from './Soda';
export const Root: React.FC = () => <Composition id="Soda" component={Soda} durationInFrames={Math.round(SODA_END * 30)} fps={30} width={1080} height={1920} />;
