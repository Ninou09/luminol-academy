import { actPagePhotos } from './act-page-photos';
import {
  aboutPhotos,
  consultationPhotos,
  editorialPhotos,
  extraPhotos,
  momentPhotos,
  newEditorialPhotos,
  peoplePhotos,
  type PeoplePhoto,
} from './people-photos';

// Existing user-reviewed illustrations and a small set of complementary
// scenes for child/family learning. No documentary claims.
export const curatedMedia = {
  act: [actPagePhotos.hero],
  child: [aboutPhotos.family, extraPhotos.childHands],
  parenting: [extraPhotos.parenting, newEditorialPhotos.teenConversation],
  learning: [consultationPhotos.learning, editorialPhotos.homework],
  family: [peoplePhotos.therapyFamily],
  about: [newEditorialPhotos.classroomMorning],
  events: [aboutPhotos.event, momentPhotos.onlineCourseFlatlay],
  library: [newEditorialPhotos.shelving],
} satisfies Record<string, readonly PeoplePhoto[]>;

export function getCuratedProgrammeMedia(slug: string): readonly PeoplePhoto[] {
  switch (slug) {
    case 'acceptance-commitment-therapy-act':
      return curatedMedia.act;
    case 'child-psychology-diagnosis-intervention':
      return curatedMedia.child;
    case 'effective-parenting-program':
      return curatedMedia.parenting;
    case 'learning-difficulties-parents-teachers':
      return curatedMedia.learning;
    case 'family-counselor-course':
      return curatedMedia.family;
    default:
      return [];
  }
}
