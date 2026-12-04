import { Html } from "@react-three/drei";

const Loader = () => {
  return (
    <Html>
      <div className='flex justify-center items-center'>
        <div className='w-20 h-20 border-2 border-line-strong border-t-accent rounded-full animate-spin motion-reduce:animate-none'></div>
      </div>
    </Html>
  );
};

export default Loader;
