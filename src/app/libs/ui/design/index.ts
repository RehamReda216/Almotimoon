// Design-system barrel (Figma redesign). Import everything from here:
//   import { ButtonComponent, TextFieldComponent, DS_FORMS, ... } from '<relative>/libs/ui/design';
// Docs: figma-exports/FOUNDATION.md · live demo: /design-system
import { ButtonComponent } from './buttons/button.component';
import { DialogComponent } from './dialog/dialog.component';
import {
  AvatarComponent, DsEmptyStateComponent, DsPaginationComponent, PillComponent, ProgressBarComponent, SectionHeadingComponent,
  SegmentedComponent, SkeletonComponent, StarRatingComponent, StatsCardComponent, StatusPillComponent,
} from './display/display.components';
import { CheckboxComponent, PasswordChecklistComponent, RadioCardsComponent } from './forms/choice-controls.component';
import { FieldFrameComponent } from './forms/field-frame.component';
import { FileDropComponent } from './forms/file-drop.component';
import { OtpInputComponent } from './forms/otp-input.component';
import { SelectFieldComponent } from './forms/select-field.component';
import { PasswordFieldComponent, TextFieldComponent, TextareaFieldComponent } from './forms/text-field.component';
import { IconComponent } from './icons/icon.component';
import { SiteFooterComponent } from './layout/site-footer.component';
import { SiteHeaderComponent } from './layout/site-header.component';
import { GatheringCardComponent } from './meetup/gathering-card.component';

export * from './assets';
export * from './icons/icon.component';
export * from './icons/icon-registry';
export * from './icons/heroicons';
export * from './buttons/button.component';
export * from './forms/control-base';
export * from './forms/validators';
export * from './forms/field-frame.component';
export * from './forms/text-field.component';
export * from './forms/select-field.component';
export * from './forms/choice-controls.component';
export * from './forms/otp-input.component';
export * from './forms/file-drop.component';
export * from './dialog/dialog.component';
export * from './display/display.components';
export * from './meetup/gathering-card.component';
export * from './layout/site-header.component';
export * from './layout/site-footer.component';
export { ConfirmService, DialogService, ConfirmHostComponent } from '../confirm.service';
export type { ConfirmOptions, PromptOptions, SuccessOptions, SuccessResult, ConfirmIcon } from '../confirm.service';
export { NotifyService } from '../notify.service';
export * from '../../utils/arabic-dates';
export * from '../../utils/export';

/** All form controls (add to `imports` with ReactiveFormsModule). */
export const DS_FORMS = [
  FieldFrameComponent, TextFieldComponent, PasswordFieldComponent, TextareaFieldComponent, SelectFieldComponent,
  CheckboxComponent, RadioCardsComponent, OtpInputComponent, FileDropComponent, PasswordChecklistComponent,
] as const;

/** Display widgets. */
export const DS_DISPLAY = [
  SectionHeadingComponent, StatsCardComponent, PillComponent, StatusPillComponent, SegmentedComponent, StarRatingComponent,
  AvatarComponent, DsEmptyStateComponent, SkeletonComponent, ProgressBarComponent, DsPaginationComponent,
] as const;

/** Everything (convenient for pages that use many pieces). */
export const DS_COMPONENTS = [
  IconComponent, ButtonComponent, DialogComponent, GatheringCardComponent, SiteHeaderComponent, SiteFooterComponent,
  ...DS_FORMS, ...DS_DISPLAY,
] as const;
