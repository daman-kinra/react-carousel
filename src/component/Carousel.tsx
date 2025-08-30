import React, { useMemo, useRef, useState } from "react";

type Props = {
  itemsPerSlide?: number;
  children: React.ReactNode;
};

const Carousel: React.FC<Props> = ({ itemsPerSlide = 1, children }) => {
  const [currentIndex, setCurrentIndex] = useState(1);
  const [isAnimationOn, setIsAnimationOn] = useState(true);
  const animationRunningRef = useRef(false);
  const coreSlides = useMemo(() => {
    const totalChildren = React.Children.count(children);
    const noOfSlides = Math.ceil(totalChildren / itemsPerSlide);
    const childrenArr = React.Children.toArray(children);

    const sl = [];
    let i = 0;
    for (let j = 0; j < noOfSlides; j++) {
      const group = [];
      for (let k = 0; k < itemsPerSlide; k++) {
        const elem = childrenArr[i++];
        if (!elem) {
          group.push(<div />);
        } else {
          group.push(elem);
        }
      }
      sl.push(
        <div className="flex gap-4 p-8 min-w-full" key={String(Math.random())}>
          {group}
        </div>
      );
    }
    return sl;
  }, [children, itemsPerSlide]);

  const handleNext = () => {
    if (animationRunningRef.current) return;
    setCurrentIndex((prev) => prev + 1);
  };

  const handlePrev = () => {
    if (animationRunningRef.current) return;
    setCurrentIndex((prev) => prev - 1);
  };

  const slides = useMemo(() => {
    const firstElem = React.cloneElement(coreSlides[coreSlides.length - 1], {
      key: "first-elem",
    });
    const lastElem = React.cloneElement(coreSlides[0], {
      key: "last-elem",
    });
    return [firstElem, ...coreSlides, lastElem];
  }, [coreSlides]);

  const onTransitionStart = () => {
    animationRunningRef.current = true;
  };
  const onTransitionEnd = () => {
    animationRunningRef.current = false;
    if (currentIndex === slides.length - 1) {
      setIsAnimationOn(false);
      setCurrentIndex(1);
    } else if (currentIndex === 0) {
      setCurrentIndex(slides.length - 2);
      setIsAnimationOn(false);
    }
    requestAnimationFrame(() =>
      requestAnimationFrame(() => setIsAnimationOn(true))
    );
  };

  const translateX = `-${100 * currentIndex}`;

  return (
    <>
      <div className="w-full max-w-full flex overflow-hidden">
        <div
          className="flex h-full min-w-fit w-full transition-all"
          onTransitionStart={onTransitionStart}
          onTransitionEnd={onTransitionEnd}
          style={{
            transitionDuration: `${isAnimationOn ? "1s" : "0ms"}`,
            transform: `translateX(${translateX}%)`,
          }}
        >
          {slides}
        </div>
      </div>
      <div className="flex w-full justify-center items-center gap-4 p-4">
        <button
          onClick={handlePrev}
          className="px-4 py-2 rounded-md text-white bg-blue-400 cursor-pointer"
        >
          Prev
        </button>
        <button
          onClick={handleNext}
          className="px-4 py-2 rounded-md text-white bg-blue-400 cursor-pointer"
        >
          Next
        </button>
      </div>
    </>
  );
};

export default Carousel;
