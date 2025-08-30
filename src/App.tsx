import Carousel from "./component/Carousel";

const data = new Array(5).fill(0);
const App = () => {
  return (
    <div className="w-screen">
      <Carousel itemsPerSlide={1}>
        {data?.map((_, index) => {
          return (
            <div
              key={String(Math.random())}
              className="text-2xl text-black bg-amber-200 h-20 w-full flex justify-center items-center rounded-md shadow"
            >
              {index + 1}
            </div>
          );
        })}
      </Carousel>
    </div>
  );
};

export default App;
