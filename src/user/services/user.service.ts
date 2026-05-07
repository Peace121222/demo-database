import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User, UserDocument } from '../schemas';
import { CreateUserInterface } from '../interfaces';

@Injectable()
export class UserService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  public async create(
    createUserDto: CreateUserInterface,
  ): Promise<UserDocument> {
    return this.userModel.create(createUserDto);
  }

  public async updateTotalScore(
    userId: string,
    scoreChange: number,
  ): Promise<void> {
    const result = await this.userModel.updateOne(
      { _id: new Types.ObjectId(userId) },
      { $inc: { totalScore: scoreChange } },
    );

    if (result.matchedCount === 0) {
      throw new NotFoundException('User not found to update score');
    }
  }

  public async findById(id: string): Promise<UserDocument> {
    const user = await this.userModel.findById(id);
    if (!user) throw new NotFoundException('User not found');
    return user;
  }
}
