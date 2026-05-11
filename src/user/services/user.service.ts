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

  public async findAll(): Promise<UserDocument[]> {
    return this.userModel.find().exec();
  }

  public async findGlobalTop(limit: number = 20): Promise<UserDocument[]> {
    return this.userModel.find().sort({ totalScore: -1 }).limit(limit).exec();
  }

  public async findByIds(ids: string[]): Promise<UserDocument[]> {
    return this.userModel
      .find({ _id: { $in: ids.map((id) => new Types.ObjectId(id)) } })
      .exec();
  }

  public async findTopUsersForDemo(limit: number): Promise<UserDocument[]> {
    return this.userModel.find().limit(limit).exec();
  }

  public async updateTotalScore(
    userId: string,
    scoreChange: number,
  ): Promise<void> {
    const result = await this.userModel.updateOne(
      { _id: new Types.ObjectId(userId) },
      { $inc: { totalScore: scoreChange } },
    );
    if (result.matchedCount === 0)
      throw new NotFoundException('User not found');
  }

  public async findById(id: string): Promise<UserDocument> {
    const user = await this.userModel.findById(new Types.ObjectId(id));
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  public async countHigherScore(score: number): Promise<number> {
    return this.userModel.countDocuments({ totalScore: { $gt: score } }).exec();
  }
}
