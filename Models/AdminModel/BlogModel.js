// BlogModel.js
import { DataTypes } from "sequelize";
import sequelize from "../../DB_Connection/MySql_Connnet.js";
import VlogCategory from "./VlogCategory_Model.js"; // import category model

const BlogModel = sequelize.define("blogs", {
    image: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    title: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    heading: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    category_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: "vlog_categories",
            key: "id",
        },
    },
    description: {
        type: DataTypes.TEXT,
        allowNull: false,
    },
}, {
    timestamps: true,
    tableName: "blogs"
});

// 👉 Define relation
BlogModel.belongsTo(VlogCategory, { foreignKey: "category_id", as: "category" });
VlogCategory.hasMany(BlogModel, { foreignKey: "category_id", as: "blogs" });

export default BlogModel;
