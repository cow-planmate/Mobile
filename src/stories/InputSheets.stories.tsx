import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { Meta, StoryObj } from '@storybook/react';
import { action } from 'storybook/actions';
import UpdatePasswordModal from '../features/auth/components/UpdatePasswordModal';
import UpdateValueModal from '../features/auth/components/UpdateValueModal';

/** 창을 닫아도 다시 열 수 있게 버튼을 함께 둔 틀. */
function Reopen({
  children,
}: {
  children: (visible: boolean, close: () => void) => React.ReactNode;
}) {
  const [visible, setVisible] = useState(true);
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Pressable
        onPress={() => setVisible(true)}
        accessibilityRole="button"
        style={{ padding: 16 }}
      >
        <Text>창 다시 열기</Text>
      </Pressable>
      {children(visible, () => setVisible(false))}
    </View>
  );
}

const meta = {
  title: '07. 창/01. 입력 창',
  parameters: { noSafeArea: true },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

// 스토리북은 내보내는 이름의 영문 순서로 정렬하므로 이름 앞에 번호를 붙여 순서를 맞춘다.

export const Case01Password: Story = {
  name: '01. 비밀번호 변경 창',
  render: () => (
    <Reopen>
      {(visible, close) => (
        <UpdatePasswordModal
          visible={visible}
          onClose={close}
          onConfirm={action('비밀번호 변경')}
        />
      )}
    </Reopen>
  ),
};

export const Case02Value: Story = {
  name: '02. 값 수정 창 (닉네임)',
  render: () => (
    <Reopen>
      {(visible, close) => (
        <UpdateValueModal
          visible={visible}
          title="닉네임 변경"
          label="닉네임"
          initialValue="민영"
          maxLength={10}
          onClose={close}
          onConfirm={action('값 수정')}
        />
      )}
    </Reopen>
  ),
};
