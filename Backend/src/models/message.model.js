import mongoose, { trusted } from "mongoose"

const messageSchema=new mongoose.Schema(
    {
        senderId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        receiverId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: false,
        },
        groupId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Group",
            required: false,
        },
        text: {
            type: String,
        },
        image: {
            type: String,
        },
    },
    {timestamps: true}
);

// Validation: either receiverId or groupId must be present
messageSchema.pre('validate', function(next) {
    if (!this.receiverId && !this.groupId) {
        const error = new Error('Either receiverId or groupId must be provided');
        return next(error);
    }
    if (this.receiverId && this.groupId) {
        const error = new Error('Message cannot have both receiverId and groupId');
        return next(error);
    }
    //next();
});

const Message=mongoose.model("Message",messageSchema);

export default Message;