import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type Props = {
  itemsPerSlide?: number;
  children: React.ReactNode;
  /** pixels you need to drag before it flips to next/prev */
  swipeThresholdPx?: number;
};

const Carousel: React.FC<Props> = ({
  itemsPerSlide = 1,
  children,
  swipeThresholdPx = 60,
}) => {
  const [currentIndex, setCurrentIndex] = useState(1);
  const [isAnimationOn, setIsAnimationOn] = useState(true);

  const animationRunningRef = useRef(false);

  // drag state
  const isDraggingRef = useRef(false);
  const startXRef = useRef(0);
  const lastXRef = useRef(0);
  const dragOffsetPxRef = useRef(0);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const pointerIdRef = useRef<number | null>(null);

  const sliderRef = useRef<HTMLDivElement>(null);

  // Build core slides as groups of itemsPerSlide
  const coreSlides = useMemo(() => {
    const totalChildren = React.Children.count(children);
    const noOfSlides = Math.ceil(totalChildren / itemsPerSlide);
    const childrenArr = React.Children.toArray(children);

    const sl: React.ReactElement[] = [];
    let i = 0;
    for (let j = 0; j < noOfSlides; j++) {
      const group: React.ReactNode[] = [];
      for (let k = 0; k < itemsPerSlide; k++) {
        const elem = childrenArr[i++];
        group.push(elem ?? <div key={`empty-${j}-${k}`} />);
      }
      sl.push(
        <div
          className="flex gap-4 p-8 min-w-full max-w-screen"
          key={`slide-${j}`}
        >
          {group}
        </div>
      );
    }
    return sl;
  }, [children, itemsPerSlide]);

  // Clone ends for infinite loop
  const slides = useMemo(() => {
    if (coreSlides.length === 0) return [];
    const firstElem = React.cloneElement(coreSlides[coreSlides.length - 1], {
      key: "first-elem",
    });
    const lastElem = React.cloneElement(coreSlides[0], {
      key: "last-elem",
    });
    return [firstElem, ...coreSlides, lastElem];
  }, [coreSlides]);

  const handleNext = () => {
    if (animationRunningRef.current || isDraggingRef.current) return;
    setCurrentIndex((prev) => prev + 1);
  };

  const handlePrev = () => {
    if (animationRunningRef.current || isDraggingRef.current) return;
    setCurrentIndex((prev) => prev - 1);
  };

  const onTransitionStart = () => {
    animationRunningRef.current = true;
  };

  const onTransitionEnd = () => {
    animationRunningRef.current = false;

    // Handle the "jump" when hitting cloned edges
    if (currentIndex === slides.length - 1) {
      // moved to the cloned last
      setIsAnimationOn(false);
      setCurrentIndex(1);
    } else if (currentIndex === 0) {
      // moved to the cloned first
      setIsAnimationOn(false);
      setCurrentIndex(slides.length - 2);
    }

    // Re-enable transition for subsequent moves
    requestAnimationFrame(() =>
      requestAnimationFrame(() => setIsAnimationOn(true))
    );
  };

  // ---- Drag / Swipe handlers using Pointer Events ----

  const getContainerWidth = () => {
    const parent = sliderRef.current?.parentElement;
    return parent?.getBoundingClientRect().width ?? 1;
  };

  const startDrag = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (animationRunningRef.current) return;

    // only left mouse button OR any touch/pen
    if (e.pointerType === "mouse" && e.button !== 0) return;

    pointerIdRef.current = e.pointerId;
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);

    isDraggingRef.current = true;
    startXRef.current = e.clientX;
    lastXRef.current = e.clientX;
    dragOffsetPxRef.current = 0;

    // Disable CSS transition while dragging
    setIsAnimationOn(false);
  }, []);

  const moveDrag = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isDraggingRef.current || pointerIdRef.current !== e.pointerId)
        return;
      const dx = e.clientX - startXRef.current;

      // Apply resistance when at the virtual ends to reduce "yank" feel
      const atLeftEdge = currentIndex === 0;
      const atRightEdge = currentIndex === slides.length - 1;
      let adjustedDx = dx;
      if ((atLeftEdge && dx > 0) || (atRightEdge && dx < 0)) {
        adjustedDx = dx * 0.35;
      }

      dragOffsetPxRef.current = adjustedDx;
      lastXRef.current = e.clientX;
      setDragOffsetPx(adjustedDx);
    },
    [currentIndex, slides.length]
  );

  const endDrag = useCallback(
    (e?: React.PointerEvent<HTMLDivElement>) => {
      if (!isDraggingRef.current) return;

      // Release capture if we have it
      if (e && pointerIdRef.current !== null) {
        try {
          (e.currentTarget as HTMLDivElement).releasePointerCapture(
            pointerIdRef.current
          );
        } catch {
          // no-op if already released
        }
      }

      isDraggingRef.current = false;

      const distance = dragOffsetPxRef.current;
      const width = getContainerWidth();
      const threshold =
        swipeThresholdPx > 0 ? swipeThresholdPx : Math.max(40, width * 0.1);

      setIsAnimationOn(true);

      if (Math.abs(distance) >= threshold) {
        if (distance < 0) {
          // dragged left --> next
          setCurrentIndex((i) => i + 1);
        } else {
          // dragged right --> prev
          setCurrentIndex((i) => i - 1);
        }
      }

      // Snap back offset to 0 (the slide movement is handled by currentIndex change)
      setDragOffsetPx(0);
      dragOffsetPxRef.current = 0;
      pointerIdRef.current = null;
    },
    [swipeThresholdPx]
  );

  // Keyboard support (optional quality-of-life)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") handleNext();
      if (e.key === "ArrowLeft") handlePrev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Base translation from index (percentage) + drag offset (pixels)
  const translateXPercent = -100 * currentIndex;
  const translate = `translateX(calc(${translateXPercent}% + ${dragOffsetPx}px))`;

  return (
    <>
      <div className="w-full max-w-full flex overflow-hidden touch-pan-y select-none">
        <div
          ref={sliderRef}
          // Pointer Events unify mouse/touch/pen
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onPointerLeave={(e) => {
            // If mouse leaves while dragging, end it
            if (isDraggingRef.current)
              endDrag(e as unknown as React.PointerEvent<HTMLDivElement>);
          }}
          className="flex h-full min-w-fit w-full transition-transform"
          onTransitionStart={onTransitionStart}
          onTransitionEnd={onTransitionEnd}
          style={{
            transitionDuration: `${isAnimationOn ? "450ms" : "0ms"}`,
            transform: translate,
            // prevent child images from starting native drag ghosts
            userSelect: isDraggingRef.current ? "none" : undefined,
            cursor: isDraggingRef.current ? "grabbing" : "grab",
          }}
        >
          {slides}
        </div>
      </div>

      <div className="flex w-full justify-center items-center gap-4 p-4">
        <button
          onClick={handlePrev}
          className="px-4 py-2 rounded-md text-white bg-blue-500 cursor-pointer"
          aria-label="Previous slide"
        >
          Prev
        </button>
        <button
          onClick={handleNext}
          className="px-4 py-2 rounded-md text-white bg-blue-500 cursor-pointer"
          aria-label="Next slide"
        >
          Next
        </button>
      </div>
    </>
  );
};

export default Carousel;
