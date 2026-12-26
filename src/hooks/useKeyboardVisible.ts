import { useEffect, useState } from 'react';
import { Keyboard } from 'react-native';

/** 키보드가 올라와 있는지. 글을 쓰는 동안 아래 고정 버튼을 접어 입력칸을 넓히는 데 쓴다. */
export function useKeyboardVisible() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () =>
      setVisible(true),
    );
    const hide = Keyboard.addListener('keyboardDidHide', () =>
      setVisible(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return visible;
}
