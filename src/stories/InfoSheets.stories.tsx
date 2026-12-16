import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Meta, StoryObj } from '@storybook/react';
import { action } from 'storybook/actions';
import PlanInfoModal from '../features/itinerary/components/PlanInfoModal';
import PrivacyPolicyModal from '../features/auth/components/PrivacyPolicyModal';
import FeedbackModal from '../features/auth/components/FeedbackModal';
import FeedLinkSheet from '../features/community/components/FeedLinkSheet';

/** 창을 닫아도 다시 열 수 있게 버튼을 함께 둔 틀. */
function Reopen({
  children,
}: {
  children: (visible: boolean, close: () => void) => React.ReactNode;
}) {
  const [visible, setVisible] = useState(true);
  return (
    <View style={styles.center}>
      <Pressable
        onPress={() => setVisible(true)}
        accessibilityRole="button"
        style={styles.reopen}
      >
        <Text>창 다시 열기</Text>
      </Pressable>
      {children(visible, () => setVisible(false))}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  reopen: { padding: 16 },
});

const meta = {
  title: '07. 창/02. 안내·선택 창',
  parameters: { noSafeArea: true },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

// 스토리북은 내보내는 이름의 영문 순서로 정렬하므로 이름 앞에 번호를 붙여 순서를 맞춘다.

export const Case01PlanInfo: Story = {
  name: '01. 일정 정보 창',
  render: () => (
    <Reopen>
      {(visible, close) => (
        <PlanInfoModal
          visible={visible}
          onClose={close}
          planName="제주 2박 3일"
          destination="제주도"
          startDate="2026-12-19"
          endDate="2026-12-21"
          adultCount={2}
          childCount={1}
          onEditName={action('이름 고치기')}
          onEditPeriod={action('기간 고치기')}
        />
      )}
    </Reopen>
  ),
};

export const Case02Privacy: Story = {
  name: '02. 개인정보 동의 약관',
  render: () => (
    <Reopen>
      {(visible, close) => (
        <PrivacyPolicyModal
          visible={visible}
          onClose={close}
          variant="consent"
        />
      )}
    </Reopen>
  ),
};

export const Case03Feedback: Story = {
  name: '03. 의견 보내기 창',
  render: () => (
    <Reopen>
      {(visible, close) => <FeedbackModal visible={visible} onClose={close} />}
    </Reopen>
  ),
};

export const Case04FeedLink: Story = {
  name: '04. 링크 거는 창',
  render: () => (
    <Reopen>
      {(visible, close) => (
        <FeedLinkSheet
          visible={visible}
          initialUrl=""
          onApply={action('링크 적용')}
          onClose={close}
        />
      )}
    </Reopen>
  ),
};
