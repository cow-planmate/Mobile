import React, { useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { action } from 'storybook/actions';
import type { ScrollView } from 'react-native';
import ItineraryEditorScreenView from '../features/itinerary/screens/ItineraryEditorScreen.view';
import { ItineraryProvider } from '../features/itinerary/contexts/ItineraryContext';
import { PlacesProvider } from '../features/itinerary/contexts/PlacesContext';
import { CoachmarkProvider } from '../features/itinerary/coachmark/CoachmarkContext';
import { formatMonthDayWeekday } from '../utils/timeUtils';
import { DAYS } from './harness/fixtures';

const noop = () => {};

function EditorStory({
  initialDayIndex = 0,
  initialEditingName = false,
  initialScheduleEdit = false,
}: {
  initialDayIndex?: number;
  initialEditingName?: boolean;
  initialScheduleEdit?: boolean;
}) {
  const [scheduleEditOpen, setScheduleEditOpen] = useState(initialScheduleEdit);
  const [selectedDayIndex, setSelectedDayIndex] = useState(initialDayIndex);
  const [tripName, setTripName] = useState('제주 2박 3일');
  const [isEditingTripName, setIsEditingTripName] =
    useState(initialEditingName);
  const timelineScrollRef = useRef<ScrollView>(null);

  return (
    <CoachmarkProvider>
      <ItineraryProvider>
        <PlacesProvider>
          <ItineraryEditorScreenView
            days={DAYS}
            selectedDayIndex={selectedDayIndex}
            setSelectedDayIndex={setSelectedDayIndex}
            tripName={tripName}
            isEditingTripName={isEditingTripName}
            setIsEditingTripName={setIsEditingTripName}
            setTripName={setTripName}
            onSaveTripName={() => setIsEditingTripName(false)}
            timelineScrollRef={timelineScrollRef}
            formatDate={formatMonthDayWeekday}
            handleUpdatePlaceTimes={action('시간 변경')}
            handleDeletePlace={action('장소 삭제')}
            handleAddPlace={action('장소 추가')}
            selectedDay={DAYS[selectedDayIndex]}
            isScheduleEditVisible={scheduleEditOpen}
            setScheduleEditVisible={setScheduleEditOpen}
            onConfirmScheduleEdit={() => setScheduleEditOpen(false)}
            destination="제주도"
            onComplete={action('편집 완료')}
            onOpenParticipants={action('편집자 열기')}
            onOpenMap={action('지도 열기')}
            onOpenShare={action('공유 열기')}
            onOpenChecklist={action('여행 준비 열기')}
            onOpenChatbot={action('챗봇 열기')}
            onUndo={action('되돌리기')}
            onRedo={action('다시 실행')}
            participantsCount={2}
            planId={null}
            onOpenDetail={action('장소 상세')}
            weatherMap={{}}
            onOpenPlanInfo={action('일정 정보')}
            onGoBack={action('뒤로')}
            pendingPlace={null}
            previewStartTime={null}
            previewEndTime={null}
            setPreviewStartTime={noop}
            setPreviewEndTime={noop}
            onConfirmPlacement={noop}
            onCancelPlacement={noop}
            onCancelPreview={noop}
          />
        </PlacesProvider>
      </ItineraryProvider>
    </CoachmarkProvider>
  );
}

const meta = {
  title: '03. 일정/01. 일정 편집',
  component: EditorStory,
  parameters: { noSafeArea: true },
} satisfies Meta<typeof EditorStory>;

export default meta;
type Story = StoryObj<typeof meta>;

// 스토리북은 내보내는 이름의 영문 순서로 정렬하므로 이름 앞에 번호를 붙여 순서를 맞춘다.

export const Case01Filled: Story = {
  name: '01. 장소가 있는 날 (1일차)',
};

export const Case02EmptyDay: Story = {
  name: '02. 비어 있는 날 (2일차)',
  args: { initialDayIndex: 1 },
};

export const Case03EditName: Story = {
  name: '03. 일정 이름 고치는 중',
  args: { initialEditingName: true },
};

export const Case04ScheduleEdit: Story = {
  name: '04. 일정 시간 바꾸는 창',
  args: { initialScheduleEdit: true },
};
