import { Equals, IsUUID } from 'class-validator';

export class CreateOrderDto {
  @IsUUID()
  courseId: string;

  /** The student ticked the purchase agreement on the checkout page. */
  @Equals(true, { message: 'You must accept the terms to continue' })
  acceptTerms: boolean;
}
