import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Score } from '../scores/score.entity.js';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index({ unique: true })
  @Column({ unique: true })
  email!: string;

  @Index({ unique: true })
  @Column({ unique: true })
  displayName!: string;

  @Column({ name: 'password_hash' })
  passwordHash!: string;

  @OneToMany(() => Score, (score) => score.user)
  scores!: Score[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
