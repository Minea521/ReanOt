import { Column, Entity, PrimaryColumn } from 'typeorm';

/** Calls made to the Bakong Open API per day (the API allows a fixed number per day). */
@Entity('bakong_api_usage')
export class BakongApiUsage {
  /** 'YYYY-MM-DD' in Asia/Phnom_Penh; prefixed with 'fake-' for fake-mode calls. */
  @PrimaryColumn({ type: 'varchar', length: 20 })
  day: string;

  @Column({ type: 'int', default: 0 })
  count: number;
}
