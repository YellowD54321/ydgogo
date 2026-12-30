import { createContext } from 'react';
import { StoneColor } from '@/constants/gameConfig';
import { MoveTree } from '@/models/moveTree/MoveTree';
import { Board } from '@/models/board/Board';
import { IMoveNode } from '@/models/moveNode/types';
import { Point } from '@/types/point';

export interface ButtonStates {
  canClear: boolean;
  canPrevious: boolean;
  canNext: boolean;
}

export interface MoveContextType {
  board: Board;
  moveTree: MoveTree;
  hoverPosition: Point | null;
  nextColor: StoneColor;
  buttonStates: ButtonStates;
  handleMouseMove: (position: Point | null) => void;
  handleClick: (position: Point) => void;
  handlePreviousStep: () => void;
  handleNextStep: () => void;
  handleClear: () => void;
  handleSwitchNode: (node: IMoveNode) => void;
}

export const MoveContext = createContext<MoveContextType | null>(null);
