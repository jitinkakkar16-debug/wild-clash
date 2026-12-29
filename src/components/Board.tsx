import React from 'react';
import type { CardInstance, GameState, PlayerId } from '../game/types';
import { MAX_CARDS_PER_LANE } from '../game/engine';
import type { FloatingPopup } from './CardView';
import { LocationLane } from './LocationLane';

interface BoardProps {
  state: GameState;
  viewer: PlayerId;
  draggingActive: boolean;
  draggingBoardCardUid: string | null;
  dragOriginLoc: number | null;
  dropHoverLoc: number | null;
  selectedHandCardUid: string | null;
  selectedBoardCardUid: string | null;
  selectedBoardCardLoc: number | null;
  spotlightCardUid: string | null;
  flipDuration: number;
  shake: boolean;
  popupsByCard: Record<string, FloatingPopup[]>;
  onLaneClick: (locIndex: number) => void;
  onCardClick: (card: CardInstance, locIndex: number) => void;
  onCardPointerDown: (e: React.PointerEvent<HTMLDivElement>, card: CardInstance, locIndex: number) => void;
  onInspectLocation: (locIndex: number) => void;
  onInspectCard: (card: CardInstance, locIndex: number) => void;
  registerLaneRef: (locIndex: number, el: HTMLDivElement | null) => void;
}

export const Board: React.FC<BoardProps> = ({
  state,
  viewer,
  draggingActive,
  draggingBoardCardUid,
  dragOriginLoc,
  dropHoverLoc,
  selectedHandCardUid,
  selectedBoardCardUid,
  selectedBoardCardLoc,
  spotlightCardUid,
  flipDuration,
  shake,
  popupsByCard,
  onLaneClick,
  onCardClick,
  onCardPointerDown,
  onInspectLocation,
  onInspectCard,
  registerLaneRef,
}) => {
  const isChoosingTarget =
    draggingActive || Boolean(selectedHandCardUid) || Boolean(selectedBoardCardUid);
  const excludeOrigin = draggingActive ? dragOriginLoc : selectedBoardCardLoc;

  return (
    <div
      className={`flex-1 min-h-0 w-full max-w-[1180px] mx-auto px-1.5 sm:px-3 py-1 sm:py-1.5 flex flex-col ${
        shake ? 'animate-shake' : ''
      }`}
    >
      <div className="grid grid-cols-3 gap-1 sm:gap-2.5 flex-1 min-h-0 w-full">
        {state.locations.map((loc) => {
          const myCount = viewer === 'p1' ? loc.p1Cards.length : loc.p2Cards.length;
          const canDropHere =
            state.phase === 'planning' &&
            isChoosingTarget &&
            myCount < MAX_CARDS_PER_LANE &&
            excludeOrigin !== loc.index;

          return (
            <LocationLane
              key={loc.index}
              state={state}
              loc={loc}
              viewer={viewer}
              dropHover={dropHoverLoc === loc.index}
              canDropHere={canDropHere}
              selectedBoardCardUid={selectedBoardCardUid}
              draggingBoardCardUid={draggingBoardCardUid}
              spotlightCardUid={spotlightCardUid}
              flipDuration={flipDuration}
              popupsByCard={popupsByCard}
              onLaneClick={onLaneClick}
              onCardClick={onCardClick}
              onCardPointerDown={onCardPointerDown}
              onInspectLocation={onInspectLocation}
              onInspectCard={onInspectCard}
              registerLaneRef={registerLaneRef}
            />
          );
        })}
      </div>
    </div>
  );
};
